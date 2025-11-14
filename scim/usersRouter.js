const express = require("express");
const { v4: uuidv4 } = require("uuid");
const { scimError } = require("./utils");
const { sfmcAdapter } = require("../sfmcAdapter");

const router = express.Router();

const BASE_URL =
  process.env.BASE_URL || `http://localhost:${process.env.PORT || 3000}`;

// Conversione internal → SCIM User
function internalToScimUser(internalUser) {
  return {
    schemas: ["urn:ietf:params:scim:schemas:core:2.0:User"],
    id: internalUser.id,
    externalId: internalUser.externalId || null,
    userName: internalUser.userName,
    name: {
      givenName: internalUser.givenName || "",
      familyName: internalUser.familyName || ""
    },
    displayName: internalUser.displayName || internalUser.userName,
    active:
      typeof internalUser.active === "boolean" ? internalUser.active : true,
    emails: internalUser.email
      ? [
          {
            value: internalUser.email,
            type: "work",
            primary: true
          }
        ]
      : [],
    meta: {
      resourceType: "User",
      location: `${BASE_URL}/scim/v2/Users/${internalUser.id}`
    }
  };
}

// Conversione SCIM → internal User
function scimToInternalUser(scimUser, existingInternalUser) {
  const base = existingInternalUser || {};

  const emails = Array.isArray(scimUser.emails) ? scimUser.emails : [];
  const primaryEmail =
    emails.find((e) => e.primary) || emails[0] || { value: "" };

  const activeFromScim =
    typeof scimUser.active === "boolean" ? scimUser.active : undefined;
  const activeFromBase =
    typeof base.active === "boolean" ? base.active : undefined;

  return {
    id: base.id || scimUser.id || uuidv4(),
    externalId: scimUser.externalId || base.externalId || null,
    userName: scimUser.userName || base.userName,
    givenName:
      scimUser.name && scimUser.name.givenName
        ? scimUser.name.givenName
        : base.givenName || "",
    familyName:
      scimUser.name && scimUser.name.familyName
        ? scimUser.name.familyName
        : base.familyName || "",
    displayName:
      scimUser.displayName ||
      base.displayName ||
      scimUser.userName ||
      base.userName,
    email: primaryEmail.value || base.email || "",
    active:
      activeFromScim !== undefined
        ? activeFromScim
        : activeFromBase !== undefined
        ? activeFromBase
        : true,
    rawScim: scimUser
  };
}

// Parsing filtro semplice: userName eq "xxx"
function parseFilter(filter) {
  if (!filter) return null;
  const match = filter.match(/^userName\s+eq\s+"([^"]+)"$/);
  if (!match) return null;
  return { attribute: "userName", operator: "eq", value: match[1] };
}

// GET /scim/v2/Users  (lista + filter)
router.get("/", async (req, res) => {
  try {
    const filter = req.query.filter || null;
    const startIndex = parseInt(req.query.startIndex || "1", 10);
    const count = parseInt(req.query.count || "100", 10);

    let internalUsers = [];

    if (filter) {
      const parsed = parseFilter(filter);
      if (!parsed) {
        return res
          .status(400)
          .json(
            scimError(
              400,
              "invalidFilter",
              `Filtro non supportato: ${filter}`
            )
          );
      }

      if (parsed.attribute === "userName" && parsed.operator === "eq") {
        const found = await sfmcAdapter.findByUserName(parsed.value);
        if (found) internalUsers = [found];
      }
    } else {
      internalUsers = await sfmcAdapter.getAllUsers();
    }

    const totalResults = internalUsers.length;
    const start = Math.max(startIndex - 1, 0);
    const end = start + count;
    const pageUsers = internalUsers.slice(start, end);

    const resources = pageUsers.map((u) => internalToScimUser(u));

    const listResponse = {
      schemas: ["urn:ietf:params:scim:api:messages:2.0:ListResponse"],
      Resources: resources,
      totalResults: totalResults,
      itemsPerPage: resources.length,
      startIndex: startIndex
    };

    res.type("application/scim+json");
    res.json(listResponse);
  } catch (err) {
    console.error("Errore in GET /Users:", err);
    res
      .status(500)
      .json(scimError(500, "serverError", "Internal server error"));
  }
});

// POST /scim/v2/Users  (creazione)
router.post("/", async (req, res) => {
  try {
    const scimUser = req.body;

    if (!scimUser || !scimUser.userName) {
      return res
        .status(400)
        .json(
          scimError(
            400,
            "invalidValue",
            "userName è obbligatorio per la creazione"
          )
        );
    }

    const internalUser = scimToInternalUser(scimUser, null);
    const saved = await sfmcAdapter.createUser(internalUser);
    const responseUser = internalToScimUser(saved);

    res
      .status(201)
      .type("application/scim+json")
      .location(`${BASE_URL}/scim/v2/Users/${responseUser.id}`)
      .json(responseUser);
  } catch (err) {
    console.error("Errore in POST /Users:", err);
    res
      .status(500)
      .json(scimError(500, "serverError", "Internal server error"));
  }
});

// GET /scim/v2/Users/:id  (lettura singolo utente)
router.get("/:id", async (req, res) => {
  try {
    const id = req.params.id;
    const user = await sfmcAdapter.getUserById(id);
    if (!user) {
      return res
        .status(404)
        .json(scimError(404, "notFound", "User not found"));
    }
    res.type("application/scim+json").json(internalToScimUser(user));
  } catch (err) {
    console.error("Errore in GET /Users/:id:", err);
    res
      .status(500)
      .json(scimError(500, "serverError", "Internal server error"));
  }
});

// DELETE /scim/v2/Users/:id  (deprovisioning)
router.delete("/:id", async (req, res) => {
  try {
    const id = req.params.id;
    const existed = await sfmcAdapter.deleteUser(id);
    if (!existed) {
      return res
        .status(404)
        .json(scimError(404, "notFound", "User not found"));
    }

    res.status(204).send();
  } catch (err) {
    console.error("Errore in DELETE /Users/:id:", err);
    res
      .status(500)
      .json(scimError(500, "serverError", "Internal server error"));
  }
});

// PATCH /scim/v2/Users/:id  (update parziale)
router.patch("/:id", async (req, res) => {
  try {
    const id = req.params.id;
    const body = req.body;

    if (!body || !Array.isArray(body.Operations)) {
      return res
        .status(400)
        .json(
          scimError(
            400,
            "invalidSyntax",
            "PATCH richiede un oggetto con 'Operations'"
          )
        );
    }

    const existing = await sfmcAdapter.getUserById(id);
    if (!existing) {
      return res
        .status(404)
        .json(scimError(404, "notFound", "User not found"));
    }

    let scimUser = existing.rawScim || internalToScimUser(existing);

    for (const op of body.Operations) {
      const operation = (op.op || op.operation || "").toLowerCase();

      if (operation !== "replace") {
        console.warn("Operazione PATCH non supportata:", operation);
        continue;
      }

      if (!op.path) {
        if (typeof op.value === "object" && op.value !== null) {
          scimUser = { ...scimUser, ...op.value };
        }
      } else {
        const path = op.path.toLowerCase();

        if (path === "active") {
          let newActive = op.value;
          if (
            typeof op.value === "object" &&
            op.value !== null &&
            "active" in op.value
          ) {
            newActive = op.value.active;
          }
          if (typeof newActive === "boolean") {
            scimUser.active = newActive;
          }
        }
      }
    }

    const updatedInternal = scimToInternalUser(scimUser, existing);
    const saved = await sfmcAdapter.updateUser(id, updatedInternal);
    if (!saved) {
      return res
        .status(404)
        .json(scimError(404, "notFound", "User not found"));
    }

    res.type("application/scim+json").json(internalToScimUser(saved));
  } catch (err) {
    console.error("Errore in PATCH /Users/:id:", err);
    res
      .status(500)
      .json(scimError(500, "serverError", "Internal server error"));
  }
});

module.exports = { usersRouter: router };
