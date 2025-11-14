function resourceTypesHandler(baseUrl) {
  return {
    Resources: [
      {
        id: "User",
        name: "User",
        endpoint: "/scim/v2/Users",
        description: "User Account",
        schema: "urn:ietf:params:scim:schemas:core:2.0:User",
        meta: {
          resourceType: "ResourceType",
          location: `${baseUrl}/scim/v2/ResourceTypes/User`
        }
      }
    ],
    totalResults: 1,
    itemsPerPage: 1,
    startIndex: 1,
    schemas: ["urn:ietf:params:scim:api:messages:2.0:ListResponse"]
  };
}

module.exports = { resourceTypesHandler };
