# CRM Al-Mohtaref

**CRM Al-Mohtaref** is a customer relationship management platform for an education-oriented organization. It covers the full path from lead capture to subscribed student: customer management, sales and subscription, academic follow-up, marketing campaigns, customer service ticketing, task management, and management reporting.

---

## Features

* **User Management**: Authentication, role-based access control, and account lifecycle. Accounts are frozen rather than deleted, so linked customer records stay intact.
* **Customer Management**: Customer and student profiles, guardian linking, notes, contact logging, status tracking, and a unified customer file with a journey timeline.
* **Sales Management**: Payment recording, course subscription, and enrollment editing. Subscribing a customer hands their data to the academic team without re-entry.
* **Academic Follow-up**: Subscribed students list, placement into groups, and the student file.
* **Campaign Management**: Registration and tracking of advertising campaigns, linked to Google Sheets lead sources.
* **Customer Service**: Ticket creation, follow-up, action logging, status changes, and escalation handling.
* **Task Management**: Task creation, assignment, subtasks, and status tracking per employee and department.
* **Notifications**: In-app notifications for task events and import results.
* **External Integration**: Customer import from Google Sheets, both on demand and on a schedule.
* **Reporting**: Sales, marketing, and customer service indicators with a consolidated administrator dashboard.
* **Course Management**: Maintenance of the courses offered by the organization.

---

## System Flow

The diagram shows how the modules depend on one another. An arrow means the target module builds on the source module.

```mermaid
flowchart LR
    UM["User Management"]
    CM["Customer Management"]
    TM["Task Management"]
    NT["Notification Management"]
    IN["External Integration"]
    SL["Sales Management"]
    CP["Campaign Management"]
    CS["Customer Service"]
    AF["Academic Follow-up"]
    RP["Reporting"]
    CR["Course Management"]
    style UM fill:#B3DAF2,stroke:#333,color:#000
    style CM fill:#28A745,stroke:#333,color:#000
    style TM fill:#C9B6F2,stroke:#333,color:#000
    style NT fill:#9E9E9E,stroke:#333,color:#000
    style IN fill:#0B3D91,stroke:#333,color:#fff
    style SL fill:#FFC27A,stroke:#333,color:#000
    style CP fill:#E8D8B9,stroke:#333,color:#000
    style CS fill:#D73A49,stroke:#333,color:#fff
    style AF fill:#800020,stroke:#333,color:#fff
    style RP fill:#00BFFF,stroke:#333,color:#000
    style CR fill:#008080,stroke:#333,color:#fff
    UM --> CM
    UM --> CR
    CR --> SL
    CM --> SL
    SL --> AF
    IN --> CM
    CM --> CS
    UM --> TM
    NT --> TM
    IN --> NT
    UM --> CP
    IN --> CP
    CP --> RP
    SL --> RP
    CS --> RP
```

---

## Screenshots

### Access and Administration

| Login | Employees and permissions |
|---|---|
| ![Login](docs/screenshots/1_login.png) | ![Employees and permissions](docs/screenshots/5_employees_permissions.png) |

### Customers

| Customers list | Unified customer profile |
|---|---|
| ![Customers list](docs/screenshots/6_clients_list.png) | ![Unified customer profile](docs/screenshots/7_client_unified_profile.png) |

### Lead Import

| Import results |
|---|
| ![Import results](docs/screenshots/3_import_results.png) |

### Campaigns

| Campaigns | Campaign questions setup |
|---|---|
| ![Campaigns](docs/screenshots/4_campaigns.png) | ![Campaign questions setup](docs/screenshots/8_campaign_questions_setup.png) |

### Tasks

| Subtasks board | Task details |
|---|---|
| ![Subtasks board](docs/screenshots/2_subtasks_kanban.png) | ![Task details](docs/screenshots/9_task_details.png) |

---

## Roles and Permissions

Access to every feature is controlled by roles and fine-grained permissions assigned to each user by an administrator. The organization is divided into four departments: **Sales**, **Marketing**, **Customer Service**, and **Academic Advising**. Each department has an employee role and a manager role, and managers inherit the capabilities of their employees. The **Admin** role inherits from all managers and additionally administers users and permissions.

---

## Tech Stack

* **Backend**: C#, .NET 8, ASP.NET Core REST API, MediatR, FluentValidation
* **Data Access**: Entity Framework Core (code-first migrations)
* **Database**: SQL Server
* **Authentication**: JWT access tokens with refresh tokens
* **External Services**: Google Sheets API
* **Client (Web)**: React, TypeScript, Vite
* **Testing**: xUnit, Moq

---

## Project Structure

```
crm-al-mohtaref/
├── docs/
│   └── screenshots/                      # Application screenshots
├── src/
│   ├── Client/                           # React web client
│   │   ├── public/
│   │   └── src/
│   │       ├── api/                      # HTTP client and interceptors
│   │       ├── app/                      # Providers, router, guards
│   │       ├── components/               # Shared UI components
│   │       ├── features/                 # Feature modules (auth, users, clients, campaigns, tasks, ...)
│   │       ├── i18n/                     # Localization (Arabic, English)
│   │       ├── layouts/
│   │       ├── permissions/              # Permission checks
│   │       └── stores/                   # Client state
│   └── Server/
│       ├── CRM.AlMohtaref.Api/           # ASP.NET Core API (startup project)
│       │   ├── Contracts/
│       │   ├── Controllers/
│       │   ├── Middlewares/
│       │   ├── secrets/                  # Google credentials (excluded from version control)
│       │   ├── Program.cs
│       │   ├── appsettings.json
│       │   └── appsettings.Development.json
│       ├── CRM.AlMohtaref.Application/   # Use cases (commands, queries, validators, interfaces)
│       ├── CRM.AlMohtaref.Domain/        # Entities and domain rules
│       └── CRM.AlMohtaref.Infrastructure/
│           ├── Data/                     # DbContext, configurations, seeders
│           ├── Migrations/
│           ├── Repositories/
│           ├── ExternalServices/         # Google Sheets and import services
│           └── BackgroundService/        # Scheduled import job
├── tests/
│   ├── CRM.AlMohtaref.Application.UnitTests/
│   └── CRM.AlMohtaref.Domain.Tests/
└── CRM-Al-Mohtaref.sln
```

The server follows Clean Architecture: **Api → Application → Domain**, with **Infrastructure** implementing the interfaces defined in Application.

---

## Prerequisites

* [.NET SDK 8.0](https://dotnet.microsoft.com/download)
* [SQL Server](https://www.microsoft.com/sql-server) (Express, Developer, or any edition) and [SQL Server Management Studio (SSMS)](https://learn.microsoft.com/sql/ssms/download-sql-server-management-studio-ssms) or Azure Data Studio
* [Node.js](https://nodejs.org/) (LTS) for the web client
* [EF Core command-line tools](https://learn.microsoft.com/ef/core/cli/dotnet): `dotnet tool install --global dotnet-ef`
* A Google Cloud service account with the Google Sheets API enabled (see [Configure Google Sheets credentials](#4-configure-google-sheets-credentials))

---

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/QF-MJ/crm-al-mohtaref.git
cd crm-al-mohtaref
```

### 2. Configure the connection string

Open `src/Server/CRM.AlMohtaref.Api/appsettings.json` (or `appsettings.Development.json` for local development) and update the database connection string so it points to your SQL Server instance.

Example:

```json
"ConnectionStrings": {
  "DefaultConnection": "Server=YOUR_SERVER_NAME;Database=YOUR_DATABASE_NAME;Trusted_Connection=True;TrustServerCertificate=True;"
}
```

### 3. Create the database

The database schema is managed through EF Core migrations. Run the following from the repository root; the database is created if it does not exist:

```bash
dotnet ef database update \
  --project src/Server/CRM.AlMohtaref.Infrastructure \
  --startup-project src/Server/CRM.AlMohtaref.Api
```

Reference data is seeded automatically when the server starts.

### 4. Configure Google Sheets credentials

Google Sheets integration (customer import and campaign linking) requires a service account key file.

1. In Google Cloud Console, create a service account and enable the **Google Sheets API** for the project.
2. Create a JSON key for the service account and download it.
3. Save it as:
   ```
   src/Server/CRM.AlMohtaref.Api/secrets/google-credentials.json
   ```
4. Share every Google Sheet the system should read with the service account's email address. Viewer access is sufficient for import.

The key file contains a private key and is excluded from version control. It must never be committed.

### 5. Run the server

**Using the command line:**

```bash
dotnet run --project src/Server/CRM.AlMohtaref.Api
```

**Using Visual Studio:**

1. Open `CRM-Al-Mohtaref.sln`.
2. Set **CRM.AlMohtaref.Api** as the startup project.
3. Build and run (**F5**).

In the Development environment, the API documentation is available through Swagger.

### 6. Run the web client

```bash
cd src/Client
npm install
npm run dev
```

The API must be running, and the client's API base URL must point to it (see `src/Client/src/lib/env.ts`).

---

## Running Tests

```bash
dotnet test
```

---

## Contributing

Contributions are welcome. To contribute:

1. Fork the repository and create a feature branch.
2. Follow the existing project structure and code style.
3. Add or update unit tests for any changed behavior.
4. Open a Pull Request describing the change.

Use the **Issues** tab to report bugs or request features.

---

## License

This project is licensed under the **MIT License**. See the [MIT License](https://choosealicense.com/licenses/mit/) for details.
