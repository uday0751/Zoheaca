# Zoheaca — Design System & UI Specification

> Provide this file to Stitch (or any design-to-code AI) to generate the full UX/UI for the Zoheaca healthcare SaaS platform. The visual reference is the attached screenshot of the marketing site. All component names map to **shadcn/ui**.

---

## 1. Brand Identity

**Product name:** Zoheaca  
**Tagline:** *Blending Care With Innovation*  
**Personality:** Premium · Trustworthy · Modern · Clean · Clinical-but-warm

---

## 2. Color System

Extracted directly from the reference screenshot.

### CSS Custom Properties (Tailwind / shadcn tokens)

```css
:root {
  /* ── Primary ── */
  --primary:           #16A34A;   /* emerald-600 — hero CTAs, active states */
  --primary-hover:     #15803D;   /* emerald-700 */
  --primary-foreground:#FFFFFF;

  /* ── Accent / Secondary ── */
  --accent:            #0EA5E9;   /* sky-500 — secondary badges, charts */
  --accent-foreground: #FFFFFF;

  /* ── Surface / Background ── */
  --background:        #FFFFFF;
  --surface:           #F8FAFC;   /* slate-50 — alternating sections */
  --surface-alt:       #F0FDF4;   /* green-50 — soft green tint panels */
  --surface-pink:      #FFF1F2;   /* rose-50 — highlight cards */

  /* ── Border ── */
  --border:            #E2E8F0;   /* slate-200 */
  --ring:              #16A34A;

  /* ── Text ── */
  --foreground:        #0F172A;   /* slate-900 */
  --muted-foreground:  #64748B;   /* slate-500 */
  --heading:           #0F172A;

  /* ── Destructive / Status ── */
  --destructive:       #EF4444;
  --warning:           #F59E0B;
  --success:           #16A34A;
  --info:              #0EA5E9;

  /* ── Dark (footer / sidebar dark mode) ── */
  --dark-bg:           #0A0F1C;
  --dark-surface:      #111827;
  --dark-border:       #1E293B;
  --dark-foreground:   #F1F5F9;
  --dark-muted:        #94A3B8;
}
```

### Tailwind Config Mapping

```js
// tailwind.config.js — extend.colors
{
  brand: {
    green:       '#16A34A',
    greenLight:  '#F0FDF4',
    greenHover:  '#15803D',
    sky:         '#0EA5E9',
    dark:        '#0A0F1C',
  }
}
```

---

## 3. Typography

| Role            | Font family    | Weight | Size (desktop) | Size (mobile) |
|-----------------|----------------|--------|----------------|---------------|
| Display hero    | Inter          | 800    | 56px / 3.5rem  | 36px          |
| H1              | Inter          | 700    | 40px / 2.5rem  | 28px          |
| H2              | Inter          | 700    | 32px / 2rem    | 24px          |
| H3              | Inter          | 600    | 22px / 1.375rem| 18px          |
| Body large      | Inter          | 400    | 18px / 1.125rem| 16px          |
| Body default    | Inter          | 400    | 16px / 1rem    | 15px          |
| Body small      | Inter          | 400    | 14px / 0.875rem| 13px          |
| Caption / label | Inter          | 500    | 12px / 0.75rem | 12px          |
| Stat number     | Inter          | 800    | 36px / 2.25rem | 28px          |

**Line heights:** headings `1.15`, body `1.65`  
**Letter spacing:** display `−0.02em`, uppercase labels `+0.08em`

---

## 4. Spacing & Layout

```
Base unit: 4px (Tailwind default)
Max content width: 1280px  (max-w-7xl)
Section vertical padding: 80px desktop / 48px mobile (py-20 / py-12)
Card gap: 24px (gap-6)
Inner card padding: 24px (p-6)
Border radius tokens:
  --radius-sm:  6px   (rounded)
  --radius-md:  12px  (rounded-xl)
  --radius-lg:  20px  (rounded-2xl)
  --radius-full: 9999px (rounded-full)
```

---

## 5. shadcn/ui Component Map

### 5.1 Global Shell

| Element        | shadcn component      | Notes                                          |
|----------------|-----------------------|------------------------------------------------|
| Top nav        | `NavigationMenu`      | Logo left, links center, CTA right             |
| Mobile nav     | `Sheet` (side drawer) | Hamburger trigger                              |
| Footer         | Custom div            | Dark bg `#0A0F1C`, 5-column grid               |
| Page loader    | `Skeleton`            | Fade-in on mount                               |
| Notifications  | `Sonner` (toast)      | Success green, error red, info sky             |

### 5.2 Landing Page Sections

| Section              | Key shadcn components                        | Layout notes                                                |
|----------------------|----------------------------------------------|-------------------------------------------------------------|
| **Hero**             | `Button` (2 variants), `Badge`               | Two-col: text left, doctor photo right; green gradient blob |
| **Stats bar**        | Custom stat tiles                            | 3-col row; `185k+ patients`, `22+ specialties`, `96% satisfaction` |
| **Trust logos**      | `Carousel` (embla)                           | Partner logos in muted grayscale                            |
| **About Us**         | `Card`, `Avatar`, `Progress`                 | Text left + 2 stacked images right; 3 stat pills below      |
| **Services**         | `Card`, `Badge`, `Carousel`                  | 3-col grid of specialty cards; colored icon circle per card |
| **Why Choose Us**    | Custom feature list + `Card`                 | Split: icon list left, doctor photo right; green/blue/pink icons |
| **Doctors**          | `Card`, `Avatar`, `Badge`, `Star` (lucide)   | 3-col responsive grid; rating + specialty chip              |
| **Testimonials**     | `Card`, `Avatar`, `Carousel`                 | Horizontal scroll; star rating + quote + name               |
| **Quality Care CTA** | `Card`, `Badge`, `Button`                    | Split bg: photo left, checklist + CTA right                 |
| **FAQ**              | `Accordion`                                  | Single-column; numbered questions                           |
| **Blog**             | `Card`, `Badge`                              | 3-col grid; category badge + date + title                   |
| **Appointment CTA**  | `Form`, `Input`, `Select`, `Button`          | Split: headline left, form card right                       |
| **Footer CTA**       | `Input`, `Button`                            | Newsletter strip; dark background                           |

### 5.3 Authentication Pages

| Page               | Components                                           |
|--------------------|------------------------------------------------------|
| Login              | `Card`, `Form`, `Input`, `Button`, `Separator`       |
| Register           | `Card`, `Form`, `Input`, `Select` (role picker), `Button` |
| OTP Verify         | `InputOTP` (shadcn), `Button`, `countdown timer`     |
| Forgot Password    | `Card`, `Form`, `Input`, `Button`                    |

Role selection on register: **Patient / Doctor / Laboratory** — rendered as `RadioGroup` with icon cards.

### 5.4 Role Dashboards (shared shell)

```
Layout: sidebar (collapsible) + main content area
Sidebar: shadcn `Sidebar` component
Top bar: `Avatar` dropdown, notification `Popover`, search `Command`
Content: scrollable main with sticky top bar
```

#### Patient Dashboard

| View                  | Key components                                                     |
|-----------------------|--------------------------------------------------------------------|
| Home / Health Summary | `Card` (health score), `Progress`, `Badge` (status), `Chart` (recharts) |
| Find Doctors          | `Command` (search), `Select` (filter), `Card` grid, `Badge`        |
| Book Appointment      | `Calendar`, `Select` (time slots), `RadioGroup` (visit type), `Button` |
| My Appointments       | `Table` or `Card` list, `Badge` (status), `Dialog` (cancel confirm) |
| Medical Records       | `Tabs`, file upload `Dropzone`, `Table`, `Button` (download)        |
| Lab Tests             | `Card` grid (packages), `Stepper` (book flow), `Badge`             |
| AI Health Tools       | `Tabs` → symptom checker `Textarea`, report upload, diet form       |
| Notifications         | `ScrollArea` list, `Badge` (unread dot)                            |
| Profile               | `Form`, `Avatar` upload, `Switch` (reminders)                      |

#### Doctor Dashboard

| View               | Key components                                                    |
|--------------------|-------------------------------------------------------------------|
| Overview           | `Card` stats (today's appointments, earnings, ratings), `Chart`   |
| Appointments       | `Table`, `Badge` (pending/confirmed/done), `Dialog` (details)     |
| Patient Records    | `Tabs`, `ScrollArea`, medical file viewer                         |
| Prescriptions      | Rich text / `Textarea`, `Button` (generate PDF)                   |
| Availability       | `Calendar`, `Switch` (slots on/off), `Form`                       |
| Earnings           | `Chart` (bar + line), `Table`, date range `Popover`               |
| Profile            | `Form`, multi-`Input`, certification upload `Dropzone`            |

#### Laboratory Dashboard

| View               | Key components                                                    |
|--------------------|-------------------------------------------------------------------|
| Overview           | Stat `Card`s, `Chart` (bookings trend)                            |
| Test Catalog       | `Table`, inline `Edit` dialog, `Badge` (category)                 |
| Bookings           | `Tabs` (home collection / in-lab), `Table`, assign staff `Select` |
| Report Upload      | `Dropzone`, link to patient `Select`, `Button`                    |
| Revenue            | `Chart`, `Table`, export `Button`                                 |

#### Admin Dashboard

| View               | Key components                                                    |
|--------------------|-------------------------------------------------------------------|
| Platform Overview  | KPI `Card` grid, `Chart` (revenue, users, appointments)           |
| User Management    | `DataTable` (shadcn), `Badge`, `Dialog` (view / ban)              |
| Verifications      | `Table`, `Badge` (pending/approved/rejected), `Button` actions    |
| Transactions       | `DataTable`, date filter `Popover`, export CSV `Button`           |
| Complaints         | `Table`, status `Badge`, `Dialog` (resolution)                    |
| Content / Banners  | image upload `Dropzone`, `Form`, `Switch` (active)                |
| AI Analytics       | custom `Card` with AI-generated insights, `Chart`                 |

---

## 6. Icon System

Use **Lucide React** exclusively (ships with shadcn).

| Purpose           | Icon name               |
|-------------------|-------------------------|
| Cardiology        | `Heart`                 |
| Ophthalmology     | `Eye`                   |
| Dermatology       | `Scan`                  |
| ENT               | `Ear`                   |
| Orthopedic        | `Bone`                  |
| Lab / Test        | `FlaskConical`          |
| Appointment       | `CalendarCheck`         |
| Prescription      | `ClipboardList`         |
| AI / Chat         | `BrainCircuit`          |
| Rating / Star     | `Star` / `StarHalf`     |
| Location          | `MapPin`                |
| Video consult     | `Video`                 |
| Home visit        | `House`                 |
| Notifications     | `Bell`                  |
| Reports / Files   | `FileText`              |
| Download          | `Download`              |
| Settings          | `Settings`              |
| Revenue           | `IndianRupee`           |
| Security          | `ShieldCheck`           |
| Verified          | `BadgeCheck`            |

---

## 7. Card Patterns

### Service Card (specialty)
```
rounded-2xl  bg-white  border border-slate-100  shadow-sm  p-6
├── Icon circle: 48×48px  rounded-full  bg-{color}-50  text-{color}-600
├── Title: font-semibold text-slate-900 mt-4
├── Description: text-sm text-slate-500 mt-1
└── Arrow link: text-brand-green text-sm font-medium
```

### Doctor Card
```
rounded-2xl  bg-white  border border-slate-100  shadow-sm  p-6
├── Avatar: 72×72px  rounded-full  object-cover
├── Name: font-semibold text-slate-900
├── Specialty: Badge variant="secondary"
├── Star rating: Lucide Star filled brand-green
└── Book Button: size="sm" variant="outline" border-brand-green
```

### Testimonial Card
```
rounded-2xl  bg-white  border border-slate-100  shadow-sm  p-6
├── Stars: 5× Lucide Star text-yellow-400
├── Quote: text-slate-600 text-sm leading-relaxed  mt-3
└── Author row: Avatar 40px + Name + role text-xs text-slate-500
```

### Stat Tile (hero bar)
```
text-center
├── Number: text-4xl font-extrabold text-slate-900
├── Suffix: text-brand-green
└── Label: text-sm text-slate-500 mt-1
```

---

## 8. Button System

```
Primary:   bg-brand-green text-white hover:bg-brand-greenHover  rounded-full  px-6 py-2.5
Secondary: border-2 border-brand-green text-brand-green bg-transparent  hover:bg-green-50  rounded-full
Ghost:     text-brand-green underline-offset-4 hover:underline
Danger:    bg-red-600 text-white hover:bg-red-700  rounded-full
Icon:      size-9 rounded-full variant="ghost"
```

All buttons use `transition-all duration-200 ease-in-out`.

---

## 9. Form Design

```
Label: text-sm font-medium text-slate-700 mb-1
Input: h-11 rounded-xl border-slate-200 focus:ring-2 focus:ring-brand-green/30 focus:border-brand-green
Select: same as Input
Textarea: min-h-[120px] same styling
Error: text-xs text-red-500 mt-1
Helper: text-xs text-slate-500 mt-1
```

---

## 10. Status Badge Colors

| Status      | Variant CSS                                           |
|-------------|-------------------------------------------------------|
| Pending     | `bg-yellow-50 text-yellow-700 border-yellow-200`      |
| Confirmed   | `bg-blue-50 text-blue-700 border-blue-200`            |
| Completed   | `bg-green-50 text-green-700 border-green-200`         |
| Cancelled   | `bg-red-50 text-red-700 border-red-200`               |
| Verified    | `bg-emerald-50 text-emerald-700 border-emerald-200`   |
| Rejected    | `bg-slate-50 text-slate-500 border-slate-200`         |

---

## 11. Animation Guidelines

Use **Framer Motion** for all transitions.

| Element          | Animation                                        | Duration |
|------------------|--------------------------------------------------|----------|
| Page transition  | `opacity: 0→1, y: 16→0`                          | 300ms    |
| Card hover       | `scale: 1→1.02, shadow: md→lg`                   | 200ms    |
| Section reveal   | `opacity: 0→1, y: 40→0` on scroll (viewport)    | 400ms    |
| Stats counter    | Animated number count-up on scroll               | 1500ms   |
| Hero gradient    | Slow radial pulse `scale: 1→1.1` loop            | 4s ease  |
| Accordion open   | Height + opacity spring                          | 250ms    |
| Toast slide-in   | `x: 100%→0` + `opacity 0→1`                     | 200ms    |
| Sidebar collapse | Width spring `240px→64px`                        | 300ms    |

---

## 12. Responsive Breakpoints

```
sm:  640px   (phone landscape)
md:  768px   (tablet)
lg:  1024px  (small desktop)
xl:  1280px  (desktop — max content width)
2xl: 1536px  (large display — cap at xl width, extra padding)
```

Grid behavior:
- Hero: `grid-cols-1 lg:grid-cols-2`
- Service cards: `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3`
- Doctor cards: `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3`
- Blog cards: `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3`
- Dashboard stats: `grid-cols-2 lg:grid-cols-4`

---

## 13. Landing Page Section Order

```
1. Navbar (sticky, blur backdrop)
2. Hero
3. Stats bar
4. Trust logos carousel
5. About Us
6. Services / Specialties (carousel on mobile)
7. Why Choose Us
8. Meet Our Doctors
9. Patient Testimonials
10. Quality Care CTA (split)
11. FAQ accordion
12. Health Blogs
13. Book Appointment CTA form
14. Footer (dark)
```

---

## 14. Dashboard Sidebar Nav Structure

### Patient
```
Home · Find Doctors · My Appointments · Lab Tests · Medical Records
AI Health Tools · Notifications · Settings · Logout
```

### Doctor
```
Overview · Appointments · Patients · Prescriptions · Availability
Earnings · Profile · Settings · Logout
```

### Laboratory
```
Overview · Bookings · Test Catalog · Reports · Revenue · Settings · Logout
```

### Admin
```
Dashboard · Users · Doctors · Laboratories · Appointments
Transactions · Complaints · Content · AI Analytics · Settings · Logout
```

---

## 15. AI Features UI

| Feature                   | UI treatment                                                    |
|---------------------------|-----------------------------------------------------------------|
| Symptom Checker           | Chat-like interface, `Textarea` input, AI card response         |
| Report Analysis           | File `Dropzone` → loading skeleton → result `Card` with colored flags |
| Diet Planner              | Multi-step `Form` → generated meal plan `Card` list             |
| Chatbot                   | Fixed `Sheet` (bottom-right), message scroll area               |
| Health Score              | Circular `Progress` ring + colored insight cards                |
| Predictive Trends         | Recharts `LineChart` comparing past vs current values           |
| Smart Recommendations     | Horizontal scroll `Card` list with confidence `Badge`           |

---

## 16. Dark Mode

All sections must support `dark:` Tailwind classes.

```
dark body bg:      #0F172A
dark surface:      #1E293B
dark border:       #334155
dark text:         #F1F5F9
dark muted:        #94A3B8
dark card bg:      #1E293B
dark input bg:     #0F172A
dark brand-green:  #22C55E  (slightly brighter for contrast)
```

Toggle via `class="dark"` on `<html>` — store preference in `localStorage`.

---

## 17. File & Component Structure (Frontend)

```
src/
├── components/
│   ├── ui/              ← shadcn auto-generated
│   ├── layout/          ← Navbar, Footer, Sidebar, DashboardShell
│   ├── landing/         ← Hero, Services, Doctors, Testimonials, FAQ, …
│   ├── auth/            ← LoginForm, RegisterForm, OTPVerify
│   ├── patient/         ← dashboard views
│   ├── doctor/
│   ├── laboratory/
│   ├── admin/
│   └── ai/              ← SymptomChecker, ReportAnalysis, Chatbot, …
├── pages/               ← route-level components
├── hooks/
├── store/               ← Redux Toolkit slices
├── lib/                 ← api client, utils, cn helper
└── assets/
```

---

## 18. Key Design Do's and Don'ts

**Do:**
- Use `rounded-2xl` or `rounded-xl` for all cards — never sharp corners
- Keep primary green `#16A34A` consistent — never use multiple greens for CTAs
- Use `shadow-sm` by default, `shadow-md` on hover
- Glassmorphism (`backdrop-blur-md bg-white/70`) only on hero overlays and the sticky nav
- Add subtle `border border-slate-100` to all cards on white backgrounds

**Don't:**
- Don't use pure black `#000000` anywhere — use `#0F172A`
- Don't use red except for error/destructive states
- Don't stack more than 2 accent colors in the same section
- Don't use font weights below 400 for body or above 800 for headings
- Don't add drop shadows heavier than `shadow-lg` outside of modals
