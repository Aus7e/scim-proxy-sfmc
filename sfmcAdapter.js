const { v4: uuidv4 } = require("uuid");

const usersById = new Map();

const sfmcAdapter = {
  async createUser(internalUser) {
    const user = { ...internalUser };
    if (!user.id) {
      user.id = uuidv4();
    }
    usersById.set(user.id, user);
    console.log("[SFMC MOCK] createUser:", user);
    return user;
  },

  async updateUser(id, internalUser) {
    if (!usersById.has(id)) return null;
    const user = { ...internalUser, id };
    usersById.set(id, user);
    console.log("[SFMC MOCK] updateUser:", user);
    return user;
  },

  async deleteUser(id) {
    const existed = usersById.delete(id);
    console.log("[SFMC MOCK] deleteUser:", id, "existed:", existed);
    return existed;
  },

  async getUserById(id) {
    return usersById.get(id) || null;
  },

  async getAllUsers() {
    return Array.from(usersById.values());
  },

  async findByUserName(userName) {
    const all = Array.from(usersById.values());
    return all.find((u) => u.userName === userName) || null;
  }
};

module.exports = { sfmcAdapter };
