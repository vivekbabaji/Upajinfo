
import os
from werkzeug.security import generate_password_hash


def create_initial_data(db, User, Product):

    admin_email = "vsoam674@gmail.com"

    admin = User.query.filter_by(email=admin_email).first()

    if not admin:

        admin_password = '1234vivek'#os.getenv("ADMIN_PASSWORD")

        if not admin_password:
            raise ValueError("ADMIN_PASSWORD is missing!")

        admin = User(
            name="Vivek Soam",
            address="Sardhana, Meerut, Uttar Pradesh, India - 250342",
            latitude=29.206083,
            longitude=77.611667,
            occupation="admin",
            email=admin_email,
            password=generate_password_hash(admin_password)
        )

        db.session.add(admin)
        db.session.flush()

        print("Admin created successfully!")

    else:
        print("Admin already exists!")

    product = Product.query.filter_by(
        user_id=admin.id,
        name="Fresh Wheat"
    ).first()

    if not product:

        product = Product(
            user_id=admin.id,
            name="Fresh Wheat",
            price=25.0,
            quantity=100,
            location="Sardhana, Meerut, Uttar Pradesh - 250342",
            latitude=29.206083,
            longitude=77.611667,
            description="Fresh quality wheat available in Sardhana, Meerut."
        )

        db.session.add(product)

        print("Demo product created successfully!")

    else:
        print("Demo product already exists!")

    db.session.commit()
