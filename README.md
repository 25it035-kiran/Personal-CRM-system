# NetworkPulse - Personal CRM System 💼

An internship-ready Personal CRM (Customer Relationship Management) system. This full-stack application allows users to handle personal network profiling, track active business or networking leads, maintain context notes from past conversations, and flag communication health status indicators.

## ⚙️ Core Technical Architecture

* **Framework Engine:** Next.js (Server Actions API Architecture)
* **Storage Matrix:** Prisma ORM connected with an integrated SQLite database file
* **Identity Cryptography:** Stateless Server-Verified Session JWT Tokens (`jose`)
* **Encryption Logic:** 10-round dynamic salting password verification via `bcryptjs`
* **Layout Structure:** Component-driven design using Tailwind CSS Framework

## 📂 Initialization Guide

1. **Install Workspace Packages:**
   ```bash
   npm install @prisma/client bcryptjs jose
   npm install --save-dev prisma @types/bcryptjs
