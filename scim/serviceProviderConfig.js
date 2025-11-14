function serviceProviderConfig() {
  return {
    schemas: ["urn:ietf:params:scim:schemas:core:2.0:ServiceProviderConfig"],
    patch: {
      supported: true
    },
    bulk: {
      supported: false,
      maxOperations: 0,
      maxPayloadSize: 0
    },
    changePassword: {
      supported: false
    },
    sort: {
      supported: false
    },
    etag: {
      supported: false
    },
    filter: {
      supported: true,
      maxResults: 200
    },
    authenticationSchemes: [
      {
        type: "oauthbearertoken",
        name: "OAuth Bearer Token",
        description:
          "Authentication scheme using the OAuth Bearer Token Standard",
        specUrl: "http://www.rfc-editor.org/info/rfc6750",
        primary: true
      }
    ],
    meta: {
      resourceType: "ServiceProviderConfig"
    }
  };
}

module.exports = { serviceProviderConfig };
