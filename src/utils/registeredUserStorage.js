const REGISTERED_USER_STORAGE_KEY = "upajinfo-registered-users";

export function getRegisteredUsers() {
  const savedUsers = localStorage.getItem(REGISTERED_USER_STORAGE_KEY);
  if (!savedUsers) {
    return [];
  }

  const users = JSON.parse(savedUsers);
  if (!Array.isArray(users)) {
    throw new Error("Saved registered user data is invalid.");
  }

  return users;
}

export function addRegisteredUser(user) {
  const users = getRegisteredUsers();
  const updatedUsers = [user, ...users];
  localStorage.setItem(REGISTERED_USER_STORAGE_KEY, JSON.stringify(updatedUsers));
  return updatedUsers;
}
