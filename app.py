
import os

from flask import Flask, request, jsonify
from flask_sqlalchemy import SQLAlchemy
from flask_cors import CORS
from werkzeug.security import check_password_hash
from initial_data import create_initial_data

from flask_jwt_extended import (
    JWTManager,
    create_access_token,
    jwt_required,
    get_jwt_identity
)

from werkzeug.security import generate_password_hash
import os
import secrets
from pathlib import Path

from dotenv import load_dotenv
from google.oauth2 import id_token
from google.auth.transport.requests import Request as GoogleRequest

load_dotenv(Path(__file__).resolve().parent / ".env.backend")

GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID")

# Initialize Flask application
app = Flask(__name__)

# Create database directory
os.makedirs(app.instance_path, exist_ok=True)

# Database configuration
db_path = os.path.join(app.instance_path, "upajinfo.db")


# app.config["SQLALCHEMY_DATABASE_URI"] = (
#     "sqlite:///" + db_path
# )

# Construct the SQLAlchemy connection string

# Create the SQLAlchemy engine


load_dotenv(Path(__file__).resolve().parent / ".env.backend")

app.config["SQLALCHEMY_DATABASE_URI"] = os.getenv("DATABASE_URL")

jwt_secret_key = os.getenv("JWT_SECRET_KEY")
if not jwt_secret_key:
    jwt_secret_key = secrets.token_urlsafe(32)
    app.logger.warning(
        "JWT_SECRET_KEY is not configured; using an ephemeral key. "
        "Configure JWT_SECRET_KEY to keep tokens valid across restarts."
    )
app.config["JWT_SECRET_KEY"] = jwt_secret_key

jwt = JWTManager(app)

# Initialize extensions
db = SQLAlchemy(app)
CORS(app)


# User Database Model
class User(db.Model):

    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)

    name = db.Column(db.String(100), nullable=False)

    address = db.Column(db.Text, nullable=False) 
    latitude = db.Column(db.Float, nullable=True)
    longitude = db.Column(db.Float, nullable=True)


    occupation = db.Column(db.String(100), nullable=False)

    email = db.Column(
        db.String(150),
        unique=True,
        nullable=False,
        index=True
    )

    password = db.Column(db.String(255), nullable=False)
    products = db.relationship(
        "Product",
        back_populates="owner",
        cascade="all, delete-orphan"
    )


class Product(db.Model):

    __tablename__ = "products"

    id = db.Column(db.Integer, primary_key=True)

    # Foreign key connected to users table
    user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id"),
        nullable=False,
        index=True
    )

    name = db.Column(db.String(150), nullable=False)

    price = db.Column(db.Float, nullable=False)

    quantity = db.Column(db.Integer, nullable=False)

    location = db.Column(db.String(200), nullable=False)
    latitude = db.Column(db.Float, nullable=True)
    longitude = db.Column(db.Float, nullable=True)


    description = db.Column(db.Text, nullable=False)

    created_at = db.Column(
        db.DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False
    )

    # Relationship with User model
    owner = db.relationship(
        "User",
        back_populates="products"
    )


from datetime import datetime, timezone
from sqlalchemy import CheckConstraint, UniqueConstraint, text

class Conversation(db.Model):
    __tablename__ = "conversations"

    id = db.Column(db.Integer, primary_key=True)

    user1_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id"),
        nullable=False
    )

    user2_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id"),
        nullable=False
    )

    created_at = db.Column(
        db.DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False
    )

    __table_args__ = (
        CheckConstraint("user1_id < user2_id"),
        UniqueConstraint("user1_id", "user2_id"),
    )


class Message(db.Model):
    __tablename__ = "messages"

    id = db.Column(db.Integer, primary_key=True)

    conversation_id = db.Column(
        db.Integer,
        db.ForeignKey("conversations.id"),
        nullable=False,
        index=True
    )

    sender_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id"),
        nullable=False
    )

    content = db.Column(db.Text, nullable=False)

    created_at = db.Column(
        db.DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False
    )

    is_read = db.Column(
        db.Boolean,
        default=False,
        nullable=False
    )


@app.route("/health", methods=["GET"])
def health_check():
    try:
        with db.engine.connect() as connection:
            connection.execute(text("SELECT 1"))
    except Exception:
        app.logger.exception("Health check failed")
        return jsonify({
            "status": "unhealthy",
            "database": "unavailable"
        }), 503

    return jsonify({
        "status": "healthy",
        "database": "ok"
    }), 200


# Registration API
@app.route("/api/auth/register", methods=["POST"])
def register():

    data = request.get_json(silent=True) or {}

    # Extract user information
    name = data.get("name")
    address = data.get("address")
    occupation = data.get("occupation")
    email = data.get("email")
    password = data.get("password")

    # Validate required fields
    if not all([
        name, address, occupation, email, password
    ]):
        return jsonify({
            "success": False,
            "message": "All fields are required"
        }), 400

    # Normalize input
    name = name.strip()
    address = address.strip()
    occupation = occupation.strip()
    email = email.strip().lower()
    

    latitude = data.get("latitude")
    longitude = data.get("longitude")
    
    # Validate coordinates if provided
    try:
        if latitude is not None:
            latitude = float(latitude)
    
        if longitude is not None:
            longitude = float(longitude)
    
    except (ValueError, TypeError):
        return jsonify({
            "success": False,
            "message": "Invalid location coordinates"
        }), 400
    
    if latitude is not None and not -90 <= latitude <= 90:
        return jsonify({"message": "Invalid latitude"}), 400
    
    if longitude is not None and not -180 <= longitude <= 180:
        return jsonify({"message": "Invalid longitude"}), 400
    
    if not all([name, address, occupation, email]):
        return jsonify({
            "success": False,
            "message": "Fields cannot be empty"
        }), 400

    if "@" not in email:
        return jsonify({
            "success": False,
            "message": "Invalid email address"
        }), 400

    if len(password) < 8:
        return jsonify({
            "success": False,
            "message": "Password must contain at least 8 characters"
        }), 400

    # Check whether email already exists
    existing_user = User.query.filter_by(
        email=email
    ).first()

    if existing_user:
        return jsonify({
            "success": False,
            "message": "Email already registered"
        }), 409

    # Hash password before saving
    hashed_password = generate_password_hash(password)

    # Create new user
    new_user = User(
        name=name,
        address=address,
        occupation=occupation,
        email=email,
        password=hashed_password,
        latitude=latitude,
        longitude=longitude
    )

    try:
        db.session.add(new_user)
        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Registration successful!",
            "user": {
                "id": new_user.id,
                "name": new_user.name,
                "email": new_user.email,
                "occupation": new_user.occupation
            }
        }), 201

    except Exception:
        db.session.rollback()

        app.logger.exception("Registration failed")

        return jsonify({
            "success": False,
            "message": "Registration failed. Please try again."
        }), 500


@app.route("/api/auth/login", methods=["POST"])
def login():

    data = request.get_json(silent=True) or {}

    email = data.get("email")
    password = data.get("password")

    # Validate input
    if not email or not password:
        return jsonify({
            "success": False,
            "message": "Email and password are required"
        }), 400

    email = email.strip().lower()

    # Find user in database
    user = User.query.filter_by(email=email).first()

    # Verify user and password
    if not user or not check_password_hash(
        user.password, password
    ):
        return jsonify({
            "success": False,
            "message": "Invalid email or password"
        }), 401

    # Successful login
    access_token = create_access_token(identity=str(user.id))
    print(access_token)
    return jsonify({
        "success": True,
        "message": "Login successful!",
        "access_token": access_token,
        "user": {
            "id": user.id,
            "name": user.name,
            "email": user.email,
            "address": user.address,
            "occupation": user.occupation
        }
    }), 200 



@app.route("/api/products", methods=["POST"])
@jwt_required()
def create_product():
    print('hii')
    # Identify currently logged-in user from JWT
    current_user_id = int(get_jwt_identity())
    
    # Check user exists
    user = db.session.get(User, current_user_id)

    if not user:
        return jsonify({
            "success": False,
            "message": "User not found"
        }), 404

    data = request.get_json(silent=True) or {}

    # Extract product details
    name = data.get("name")
    price = data.get("price")
    quantity = data.get("quantity")
    location = data.get("location")
    description = data.get("description")
    latitude = data.get("latitude")
    longitude = data.get("longitude")

    # Validate required fields
    if not all([
        name, location, description,
        price is not None,
        quantity is not None
    ]):
        return jsonify({
            "success": False,
            "message": "All product fields are required"
        }), 400

    name = str(name).strip()
    location = str(location).strip()
    description = str(description).strip()

    if not name or not location or not description:
        return jsonify({
            "success": False,
            "message": "Product fields cannot be empty"
        }), 400

    # Validate numeric values
    try:
        price = float(price)
        quantity = int(quantity)
        latitude = float(latitude) if latitude is not None else None
        longitude = float(longitude) if longitude is not None else None

        if not __import__("math").isfinite(price):
            raise ValueError()

        if price <= 0 or quantity <= 0:
            raise ValueError()
        if latitude is not None and not -90 <= latitude <= 90:
            raise ValueError()
        if longitude is not None and not -180 <= longitude <= 180:
            raise ValueError()

    except (ValueError, TypeError, OverflowError):
        return jsonify({
            "success": False,
            "message": "Price, quantity, and location coordinates must be valid"
        }), 400

    # Create product linked to current user
    new_product = Product(
        user_id=current_user_id,
        name=name,
        price=price,
        quantity=quantity,
        location=location,
        description=description,
        latitude=latitude,
        longitude=longitude
    )
    print(f"Creating product: {new_product.name}, Price: {new_product.price}, Quantity: {new_product.quantity}")

    try:
        db.session.add(new_product)
        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Product added successfully!",
            "product": {
                "id": new_product.id,
                "user_id": new_product.user_id,
                "name": new_product.name,
                "price": new_product.price,
                "quantity": new_product.quantity,
                "location": new_product.location,
                "description": new_product.description,
                "createdAt": new_product.created_at.isoformat()
            }
        }), 201

    except Exception:
        db.session.rollback()
        app.logger.exception("Product creation failed")

        return jsonify({
            "success": False,
            "message": "Could not save product"
        }), 500


@app.route("/api/auth/google", methods=["POST"])
def google_login():

    data = request.get_json(silent=True) or {}

    google_token = data.get("credential")

    if not google_token:
        return jsonify({
            "success": False,
            "detail": "Google credential is required"
        }), 400

    if not GOOGLE_CLIENT_ID:
        return jsonify({
            "success": False,
            "detail": "Google Client ID is not configured"
        }), 500

    try:
        # Step 1: Verify Google ID Token
        idinfo = id_token.verify_oauth2_token(
            google_token,
            GoogleRequest(),
            GOOGLE_CLIENT_ID
        )

        # Step 2: Get verified email
        email = idinfo.get("email", "").strip().lower()
        email_verified = idinfo.get("email_verified", False)

        if not email or email_verified is not True:
            return jsonify({
                "success": False,
                "detail": "Google email is not verified"
            }), 401

        # Step 3: Get user's name
        name = idinfo.get("name") or email.split("@")[0]

        # Step 4: Check whether user already exists
        user = User.query.filter_by(email=email).first()

        # Step 5: Create new user if not found
        if not user:

            random_password = secrets.token_urlsafe(32)

            user = User(
                name=name,
                email=email,
                address="",
                occupation="",
                password=generate_password_hash(random_password)
            )

            db.session.add(user)
            db.session.commit()

        # Step 6: Generate your Flask JWT
        access_token = create_access_token(
            identity=str(user.id)
        )

        # Step 7: Return response
        return jsonify({
            "success": True,
            "detail": "Google login successful",
            "access_token": access_token,
            "user": {
                "id": user.id,
                "name": user.name,
                "email": user.email,
                "address": user.address,
                "occupation": user.occupation
            }
        }), 200

    except ValueError:
        return jsonify({
            "success": False,
            "detail": "Invalid or expired Google token"
        }), 401

    except Exception:
        db.session.rollback()

        app.logger.exception("Google login failed")

        return jsonify({
            "success": False,
            "detail": "Internal server error"
        }), 500

# Initialize database tables
@app.route("/api/products", methods=["GET"])
@jwt_required()
def get_products():

    # Logged-in user ki ID
    current_user_id = int(get_jwt_identity())

    # Sirf current user ke products
    products = Product.query.filter_by(
        user_id=current_user_id
    ).all()

    result = []

    for product in products:
        result.append({
            "id": product.id,
            "name": product.name,
            "price": product.price,
            "location": product.location,
            "quantity": product.quantity,
            "description": product.description,
            "createdAt": product.created_at.isoformat()
                if product.created_at else None
        })

    return jsonify(result), 200

@app.route("/api/products_all", methods=["GET"])
def get_all_products():

    products = Product.query.all()

    result = []

    for product in products:

        farmer = db.session.get(User, product.user_id)

        result.append({
            "id": product.id,
            "crop": product.name,
            "farmer": farmer.name if farmer else "Unknown Farmer",
            "farmer_id": farmer.id if farmer else None,
            "village": product.location,
            "latitude": product.latitude,
            "longitude": product.longitude,
            "qtyKg": product.quantity,
            "pricePerKg": product.price,
            "ready": "आज",
            "description": product.description
        })

    return jsonify(result), 200
@app.route("/api/products/<int:product_id>", methods=["DELETE"])
@jwt_required()
def delete_product(product_id):

    current_user_id = int(get_jwt_identity())

    product = db.session.get(Product, product_id)

    if not product:
        return jsonify({
            "message": "Product not found"
        }), 404

    current_user = db.session.get(User, current_user_id)
    is_admin = (
        current_user is not None
        and (current_user.occupation or "").strip().lower() == "admin"
    )

    if product.user_id != current_user_id and not is_admin:
        return jsonify({
            "message": "You cannot delete another user's product"
        }), 403

    db.session.delete(product)
    db.session.commit()

    return jsonify({
        "message": "Product deleted successfully"
    }), 200
from flask import jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity


@app.route("/api/chats", methods=["GET"])
@jwt_required()
def get_chats():

    # Step 1: Get logged-in user's ID
    current_user_id = int(get_jwt_identity())

    # Step 2: Find all chats of current user
    chats = Conversation.query.filter(
        db.or_(
            Conversation.user1_id == current_user_id,
            Conversation.user2_id == current_user_id
        )
    ).all()

    chat_list = []

    # Step 3: Process each chat
    for chat in chats:

        # Find the other user
        if chat.user1_id == current_user_id:
            other_user_id = chat.user2_id
        else:
            other_user_id = chat.user1_id

        other_user = db.session.get(User, other_user_id)

        # Step 4: Find latest message
        last_message = Message.query.filter_by(
            conversation_id=chat.id
        ).order_by(
            Message.created_at.desc(),
            Message.id.desc()
        ).first()

        # Step 5: Count unread messages
        unread_count = Message.query.filter(
            Message.conversation_id == chat.id,
            Message.sender_id != current_user_id,
            Message.is_read == False
        ).count()

        # Step 6: Prepare response
        chat_list.append({

            "id": chat.id,

            "other_user": {
                "id": other_user.id,
                "name": other_user.name
            } if other_user else None,

            "last_message": (
                last_message.content if last_message else None
            ),

            "last_message_time": (
                last_message.created_at.strftime("%d %b %I:%M %p")
                if last_message else None
            ),

            "unread_count": unread_count
        })

    # Step 7: Return JSON
    return jsonify({
        "chats": chat_list
    }), 200

@app.route("/api/chats", methods=["POST"])
@jwt_required()
def create_chat():

    current_user_id = int(get_jwt_identity())

    data = request.get_json(silent=True) or {}

    other_user_id = data.get("user_id")

    if not other_user_id:
        return jsonify({"message": "User ID is required"}), 400

    try:
        other_user_id = int(other_user_id)
    except (ValueError, TypeError):
        return jsonify({"message": "Invalid user ID"}), 400

    if other_user_id == current_user_id:
        return jsonify({"message": "Cannot chat with yourself"}), 400

    other_user = db.session.get(User, other_user_id)

    if not other_user:
        return jsonify({"message": "User not found"}), 404

    # Check existing conversation
    existing_chat = Conversation.query.filter(
        db.or_(
            db.and_(
                Conversation.user1_id == current_user_id,
                Conversation.user2_id == other_user_id
            ),
            db.and_(
                Conversation.user1_id == other_user_id,
                Conversation.user2_id == current_user_id
            )
        )
    ).first()

    if existing_chat:
        return jsonify({
            "message": "Chat already exists",
            "chat_id": existing_chat.id
        }), 200

    # Create new chat
    user1_id, user2_id = sorted((current_user_id, other_user_id))
    new_chat = Conversation(user1_id=user1_id, user2_id=user2_id)

    db.session.add(new_chat)
    db.session.commit()

    return jsonify({
        "message": "Chat created successfully",
        "chat_id": new_chat.id
    }), 201


@app.route("/api/chats/<int:chat_id>/messages", methods=["GET"])
@jwt_required()
def get_chat_messages(chat_id):
    current_user_id = int(get_jwt_identity())
    conversation = db.session.get(Conversation, chat_id)

    if not conversation or current_user_id not in (conversation.user1_id, conversation.user2_id):
        return jsonify({"message": "Conversation not found"}), 404

    other_user_id = (
        conversation.user2_id
        if conversation.user1_id == current_user_id
        else conversation.user1_id
    )
    other_user = db.session.get(User, other_user_id)
    messages = Message.query.filter_by(
        conversation_id=conversation.id
    ).order_by(Message.created_at.asc(), Message.id.asc()).all()

    return jsonify({
        "other_user": {
            "id": other_user.id,
            "name": other_user.name
        } if other_user else None,
        "messages": [{
            "id": item.id,
            "sender_id": item.sender_id,
            "content": item.content,
            "created_at": item.created_at.isoformat(),
            "is_mine": item.sender_id == current_user_id
        } for item in messages]
    }), 200


@app.route("/api/chats/<int:chat_id>/messages", methods=["POST"])
@jwt_required()
def create_chat_message(chat_id):
    current_user_id = int(get_jwt_identity())
    conversation = db.session.get(Conversation, chat_id)

    if not conversation or current_user_id not in (conversation.user1_id, conversation.user2_id):
        return jsonify({"message": "Conversation not found"}), 404

    data = request.get_json(silent=True) or {}
    content = data.get("content")
    if not isinstance(content, str) or not content.strip():
        return jsonify({"message": "Message cannot be empty"}), 400

    new_message = Message(
        conversation_id=conversation.id,
        sender_id=current_user_id,
        content=content.strip()
    )
    db.session.add(new_message)
    db.session.commit()

    return jsonify({
        "message": {
            "id": new_message.id,
            "sender_id": new_message.sender_id,
            "content": new_message.content,
            "created_at": new_message.created_at.isoformat(),
            "is_mine": True
        }
    }), 201

with app.app_context():
    db.create_all()
    create_initial_data(db, User, Product)

# Run Flask server
if __name__ == "__main__":
    app.run(
        host="127.0.0.1",
        port=5000,
        debug=True
    )
