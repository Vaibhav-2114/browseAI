# Security Model

Vaibhav Browser Agent is local-first. Browser profiles, task logs, screenshots, downloads, memory, and vault records are stored under `data/` by default.

## Credential Vault

- Secrets are encrypted with Fernet from `cryptography`.
- Set `VAIBHAV_VAULT_KEY` in production.
- If no key is set, a local development key is generated at `data/.vault.key`.
- API responses expose only credential metadata.
- browser-use receives secrets through scoped `sensitive_data`, not prompt text.

## Domain Controls

Use:

```env
VAIBHAV_ALLOWED_DOMAINS=*.google.com,*.linkedin.com
VAIBHAV_BLOCKED_DOMAINS=*.gambling.example
```

The browser-use `Browser` is configured with allowed and prohibited domains, and the local policy helper can be extended for plugin-specific rules.

## Safe Mode

`VAIBHAV_SAFE_MODE=true` instructs the agent to request confirmation before irreversible actions such as payments, purchases, bookings, final submissions, account deletion, or money transfer.

## CAPTCHA and 2FA

CAPTCHAs should be solved manually in the visible browser. TOTP secrets can be stored in the vault and are passed to browser-use using the `bu_2fa_code` naming convention.

