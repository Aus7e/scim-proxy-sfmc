function scimError(status, scimType, detail) {
  return {
    schemas: ["urn:ietf:params:scim:api:messages:2.0:Error"],
    scimType: scimType,
    detail: detail,
    status: String(status)
  };
}

module.exports = { scimError };
