export const CHECKLIST_TEMPLATES: Record<string, { title: string; description: string; steps: string[] }> = {
  OIDC: {
    title: "Azure AD B2C — OIDC sign-in for ASP.NET Core",
    description: "Sign users in to an ASP.NET Core web app with an Azure AD B2C user flow using OpenID Connect.",
    steps: [
      "Create (or select) an Azure AD B2C tenant and link it to a subscription",
      "Register the web app in App registrations; note the Application (client) ID",
      "Add redirect URI https://localhost:5001/signin-oidc and front-channel logout URL",
      "Create a 'Sign up and sign in' user flow (e.g. B2C_1_susi) and choose claims",
      "Add Microsoft.Identity.Web and Microsoft.Identity.Web.UI NuGet packages",
      "Configure AzureAdB2C section in appsettings.json (Instance, Domain, ClientId, SignUpSignInPolicyId)",
      "Call builder.Services.AddAuthentication(OpenIdConnectDefaults.AuthenticationScheme).AddMicrosoftIdentityWebApp(...)",
      "Add app.UseAuthentication() before app.UseAuthorization()",
      "Protect controllers/pages with [Authorize] and verify claims in HttpContext.User",
      "Test sign-in, sign-out, and token claims end-to-end (Playwright)",
    ],
  },
  "OAuth 2.1 (Auth Code + PKCE)": {
    title: "Azure AD B2C — OAuth 2.1 Auth Code + PKCE for a SPA calling an API",
    description: "Public client (SPA) obtains access tokens with PKCE and calls a protected ASP.NET Core Web API.",
    steps: [
      "Register the Web API; expose an API with scope (e.g. api://<id>/tasks.read)",
      "Register the SPA with redirect URI type 'Single-page application'",
      "Grant the SPA delegated permission to the API scope and grant admin consent",
      "Configure MSAL.js with authority https://<tenant>.b2clogin.com/<tenant>.onmicrosoft.com/B2C_1_susi",
      "Request tokens with loginRedirect/acquireTokenSilent (PKCE is automatic)",
      "In the API: AddMicrosoftIdentityWebApi(builder.Configuration, \"AzureAdB2C\")",
      "Validate scope with [RequiredScope(\"tasks.read\")] on controllers",
      "Configure CORS for the SPA origin",
      "Verify 401 without token and 200 with token via Playwright API tests",
    ],
  },
  "OAuth 2.1 (Client Credentials)": {
    title: "Client credentials flow for service-to-service calls",
    description: "Daemon or background service acquires an app-only token to call a protected API.",
    steps: [
      "Register the daemon app and create a client secret or certificate (store in Key Vault)",
      "Define an app role on the API registration and assign it to the daemon",
      "Acquire token with ConfidentialClientApplication.AcquireTokenForClient(scopes: api://<id>/.default)",
      "Validate the roles claim in the API using policy-based authorization",
      "Rotate secrets and monitor sign-in logs",
    ],
  },
};

export function templateFor(protocol: string) {
  return CHECKLIST_TEMPLATES[protocol] ?? null;
}
