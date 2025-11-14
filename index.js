const express = require("express");
const morgan = require("morgan");
const bodyParser = require("body-parser");
const dotenv = require("dotenv");
const { usersRouter } = require("./scim/usersRouter");
const { serviceProviderConfig } = require("./scim/serviceProviderConfig");
const { schemasHandler } = require("./scim/schemas");
const { resourceTypesHandler } = require("./scim/resourceTypes");
const { scimError } = require("./scim/utils");

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const BASE_URL = process.env.BASE_URL || `http://localhost:${PORT}`;

// Middleware logging + parsing JSON SCIM
app.use(morgan("dev"));
app.use(
  bodyParser.json({
    type: ["application/json", "application/scim+json"]
  })
);

// Middleware autenticazione Bearer per SCIM (come farà Azure)
app.use((req, res, next) => {
  const expectedToken = process.env.SCIM_BEARER_TOKEN;

  if (!expectedToken) {
    console.warn(
      "ATTENZIONE: SCIM_BEARER_TOKEN non configurato. Autenticazione DISABILITATA (solo per dev)."
    );
    return next();
  }

  const authHeader = req.headers.authorization || "";
  if (!authHeader.startsWith("Bearer ")) {
    return res
      .status(401)
      .json(scimError(401, "unauthorized", "Missing Bearer token"));
  }

  const token = authHeader.substring("Bearer ".length);
  if (token !== expectedToken) {
    return res
      .status(403)
      .json(scimError(403, "forbidden", "Invalid Bearer token"));
  }

  next();
});

// Endpoint SCIM di “capabilities”

// 1) ServiceProviderConfig
app.get("/scim/v2/ServiceProviderConfig", (req, res) => {
  res.type("application/scim+json");
  res.json(serviceProviderConfig());
});

// 2) Schemas
app.get("/scim/v2/Schemas", (req, res) => {
  res.type("application/scim+json");
  res.json(schemasHandler());
});

// 3) ResourceTypes
app.get("/scim/v2/ResourceTypes", (req, res) => {
  res.type("application/scim+json");
  res.json(resourceTypesHandler(BASE_URL));
});

// 4) Users
app.use("/scim/v2/Users", usersRouter);

// Healthcheck semplice
app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

// Gestione errori generici
app.use((err, req, res, next) => {
  console.error("Errore non gestito:", err);
  res
    .status(500)
    .json(scimError(500, "serverError", "Internal server error"));
});

app.listen(PORT, () => {
  console.log(`SCIM proxy in ascolto su ${BASE_URL}`);
});
