# N3RAH BOOK

Multi-tenant Indian GST Billing, Inventory, CRM & Manufacturing ERP desktop and web application.

## Key Capabilities
- **Multi-Tenant Firm Workspaces**: Create and switch between completely isolated firms, each with its own inventory, invoices, CRM contacts, ledger, and PostgreSQL sync settings.
- **GST Tax Invoices (4-Copy A4 Print & Vector PDF)**: Print or download all four A4 copies (*Original for Recipient*, *Duplicate for Transporter*, *Triplicate for Supplier*, *Extra Copy*) with per-firm custom logo, adjustable-opacity watermark, and compact UPI payment QR code.
- **CRM & GST Taxpayer Lookup**: Auto-fetch party details by GSTIN or party name.
- **Live PostgreSQL Sync & Snapshots**: Sync any firm's database with an external PostgreSQL instance or export/restore full JSON and SQL backups.

## Cloud Build Windows `.exe` via GitHub Actions

This repository includes `.github/workflows/build-windows-exe.yml` to build Windows 64-bit installers automatically in the cloud:

1. Push this repository to GitHub (`main` or `master` branch).
2. Open the **Actions** tab → **Build Windows EXE**.
3. Wait ~2–3 minutes and download **`N3RAH-BOOK-Windows-EXE`** from **Artifacts** (contains `N3RAH-BOOK-Setup-1.0.0.exe` and `N3RAH-BOOK-Portable-1.0.0.exe`).
4. Push a version tag (e.g., `git tag v1.0.0 && git push origin v1.0.0`) to publish both `.exe` installers directly to **GitHub Releases**.

See [WINDOWS_EXE_BUILD.md](./WINDOWS_EXE_BUILD.md) for full details and local Windows build steps.

## Local Development

```bash
npm install
npm run dev
```

App runs on `http://localhost:3000`.
