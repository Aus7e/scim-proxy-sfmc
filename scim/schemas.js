function userSchema() {
  return {
    id: "urn:ietf:params:scim:schemas:core:2.0:User",
    name: "User",
    description: "User Account",
    attributes: [
      {
        name: "userName",
        type: "string",
        multiValued: false,
        required: true,
        caseExact: false,
        mutability: "readWrite",
        returned: "always",
        uniqueness: "server"
      },
      {
        name: "name",
        type: "complex",
        multiValued: false,
        required: false,
        subAttributes: [
          {
            name: "givenName",
            type: "string",
            multiValued: false,
            required: false
          },
          {
            name: "familyName",
            type: "string",
            multiValued: false,
            required: false
          }
        ]
      },
      {
        name: "displayName",
        type: "string",
        multiValued: false
      },
      {
        name: "active",
        type: "boolean",
        multiValued: false,
        required: false,
        mutability: "readWrite",
        returned: "default"
      },
      {
        name: "emails",
        type: "complex",
        multiValued: true,
        required: false,
        subAttributes: [
          {
            name: "value",
            type: "string"
          },
          {
            name: "primary",
            type: "boolean"
          },
          {
            name: "type",
            type: "string"
          }
        ]
      },
      {
        name: "externalId",
        type: "string",
        multiValued: false,
        required: false
      }
    ],
    meta: {
      resourceType: "Schema"
    }
  };
}

function schemasHandler() {
  return {
    Resources: [userSchema()],
    totalResults: 1,
    itemsPerPage: 1,
    startIndex: 1,
    schemas: ["urn:ietf:params:scim:api:messages:2.0:ListResponse"]
  };
}

module.exports = { schemasHandler, userSchema };
