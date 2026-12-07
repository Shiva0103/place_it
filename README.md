# 🛍️ PickIt - Hyperlocal Mobile Web App

A modern, mobile-first web application designed for seamless phone usage, connecting local stores (from emergency medicines to big function supplies) directly to customers via **WhatsApp**, with automated order acceptance, an **interactive Google Maps precision address picker & route navigation map**, and **mandatory multi-role authentication & Super Admin management of non-confidential platform data**.

---

## 👥 4 Distinct Portals & Mandatory Authentication

Every login across all roles requires cryptographic credential verification (**Gmail / Mobile Number + Password**). There are zero auto-login shortcuts or unauthenticated portal bypasses.

### 1. 🛡️ Super Admin Portal
* **Master Control Dashboard**: View platform metrics (Stores, Customers, Owners, Drivers, Orders).
* **Full Non-Confidential Info Management**:
  * **Stores**: Add, edit, activate/hide, verify, or delete stores; modify calling phone/WhatsApp, hours, and exact Google Maps registered addresses.
  * **Customers, Shop Owners & Drivers**: Add, edit, verify, suspend/activate, or delete non-confidential profile details (Name, Gmail, Mobile, Linked Store, Vehicle info, and Google Maps registered address). Confidential passwords remain strictly isolated & hashed — never visible or editable by Admin.
  * **Orders**: Update order statuses, assign/reassign delivery partners, update delivery addresses/notes, and edit delivery fees.
  * **Service Areas & App Config**: Add/edit Google Maps quick-select neighborhood hubs, support helplines, banner notices, and optional Google Maps API key.

### 2. 🏪 Separate Store Access Login (Shop Owner Mode)
* **Isolated Store Access**: Each shop has its own dedicated authenticated login and dashboard.
* **Exact Registered Google Maps Location & Details**: Pin exact registered addresses (street, building/shop name, area, city, pincode, 6-decimal GPS coordinates) and update WhatsApp/phone numbers.
* **Incoming Orders**: Review WhatsApp orders received specifically for their shop, confirm package type & weight, and dispatch to delivery partners.

### 3. 🛵 Delivery Agent Portal (Rider Mode)
* **Dedicated Driver Hub**: Drivers register with their Gmail, mobile number, password, vehicle type (Bike, Scooter, Load Auto, Mini Truck), and vehicle plate number.
* **Job Feed & Dispatch**: Accept orders ready for pickup at stores.
* **Interactive Route Map**:
  * 🟢 Store pickup point (with one-touch shop call button)
  * 🔴 Customer delivery point (with one-touch customer call button)
  * 🛣️ Visual route polyline and live rider position
  * 🗺️ Turn-by-turn driving navigation launch in Google Maps
* **Delivery Lifecycle**: `Assigned` ➔ `Picked Up from Store` ➔ `Delivered`.

### 4. 🛒 Customer Portal
* Register and sign in with Gmail, mobile number, password, and exact Google Maps delivery address.
* Hyperlocal store discovery (Pharmacies, Big Function Needs, Groceries, Hardware, etc.) using exact GPS or Google Maps address search.
* One-click **"Order on WhatsApp"** with pre-filled items, exact pinned delivery address + Maps link, and order reference ID.
* Customer-scoped Order history and route tracking.

---

## 🔐 Initial Seeded Accounts

All logins validate credentials against cryptographically salted SHA-256 hashes (or Supabase Auth when connected):

| Role | Email / Gmail | Mobile Number | Notes |
|---|---|---|---|
| **Super Admin (Shiva Kumar)** | `shivakumarkodityala@gmail` or `shivakumarkodityala@gmail.com` | `9440987964` | 🔒 Encrypted client-side auth (Zero DB storage); master platform control |
| **Apollo Pharmacy Owner** | `apollo@pickit.com` | `+91 98450 11223` | Manages Apollo Pharmacy (`store123`) |
| **Royal Tent House Owner** | `royaltents@pickit.com` | `+91 99887 66554` | Manages Royal Grand Tent House (`store123`) |
| **Delivery Rider (Alex)** | `rider@pickit.com` | `+91 98112 33445` | Bike rider (`rider123`) |
| **Customer (Rahul)** | `rahul@gmail.com` | `+91 98765 43210` | Mobile customer (`pass123`) |

---

## 📍 Modifying Store Locations & Phone Numbers

Both **Super Admins** and **Shop Owners** can modify store details:
1. **As Super Admin**: Go to the **Admin Control** tab (or bottom bar) ➔ Tap **"Edit"** on any store ➔ Update phone numbers, WhatsApp, full address, and GPS coordinates ➔ Tap **"Save & Update Store Details"**.
2. **As Shop Owner**: Sign in to your store ➔ Go to **My Store** tab ➔ Tap **"Edit Store"** on the banner ➔ Update phone, WhatsApp, or address/GPS pin.

---

## 🚀 How to Run the App

### Option A: Local Development (Fastest)
```bash
npm run dev
```
* **Desktop**: Open `http://localhost:5173`
* **Mobile Phone**: Connect your phone to the same Wi-Fi and open the network IP shown in your terminal (e.g., `http://192.168.x.x:5173`).

---

### Option B: Docker & Docker Compose (Containerized Production)

Make sure Docker Desktop is running, then run:

```bash
# Build and run with Docker Compose (Web App + PostgreSQL Database)
docker compose up -d --build
```

* **Web Application**: Open `http://localhost:8080` in your browser or phone.
* **Database**: PostgreSQL container runs on `localhost:5432` with pre-loaded `supabase_schema.sql`.

#### To stop containers:
```bash
docker compose down
```

#### Development with Docker (Hot-Reloading):
```bash
docker compose -f docker-compose.dev.yml up
```

---

## 🗄️ Database & Cloud Realtime Setup

### 1. Supabase (Recommended for Multi-Phone Cloud Realtime)
1. Create a free project at [supabase.com](https://supabase.com).
2. Go to **SQL Editor** ➔ Paste the contents of [`supabase_schema.sql`](./supabase_schema.sql) ➔ Click **Run**.
3. Copy your Project URL & Anon Key into `.env`:
   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-public-key
   ```
4. All customer WhatsApp orders, vendor approvals, and delivery partner live route updates will sync instantly across phones!

### 2. Self-Hosted PostgreSQL (via Docker)
If you prefer running your own database without any third-party cloud, the included `docker-compose.yml` automatically launches a PostgreSQL 16 container with the schema preloaded into `/docker-entrypoint-initdb.d/init.sql`.
