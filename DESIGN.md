# DESIGN.md — UI / UX Specification

## 1. Direction

Style: quiet, functional, native, student-oriented.

The app should look like a small productivity utility designed by a human product team, not a generated landing page transplanted into mobile.

Visual references in principle:
- native settings/productivity apps
- restrained academic tools
- simple calendar/task apps

Do not copy any specific branded app.

## 2. Anti-AI-Slop Rules

Hard rules:
- no gradients
- no glass panels
- no glow
- no decorative abstract blobs
- no massive hero cards
- no faux-3D charts
- no "Your productivity journey" type copy
- no random emojis
- no excessive 20–28px corner radii
- no five different accent colors on one screen
- no card around every list item

Use hierarchy from:
- spacing
- weight
- size
- separators
- alignment

## 3. Color Tokens

### Light

- background: `#F6F7F8`
- surface: `#FFFFFF`
- surfaceRaised: `#FFFFFF`
- textPrimary: `#17191C`
- textSecondary: `#626973`
- textTertiary: `#8A919B`
- border: `#E2E5E9`
- accent: `#4F67E8`
- accentSoft: `#EEF1FF`
- success: `#1D7A55`
- warning: `#A66A16`
- danger: `#C44747`
- overlay: `rgba(16, 18, 22, 0.42)`

### Dark

- background: `#0E1013`
- surface: `#15181D`
- surfaceRaised: `#1A1E24`
- textPrimary: `#F2F4F6`
- textSecondary: `#A6ADB7`
- textTertiary: `#747C87`
- border: `#292E36`
- accent: `#7E91F2`
- accentSoft: `#20294B`
- success: `#52B88A`
- warning: `#D5A14D`
- danger: `#E07171`
- overlay: `rgba(0, 0, 0, 0.56)`

Use accent for:
- primary buttons
- selected tabs/segments
- focus timer progress
- selected date

Do not use accent as large background blocks.

## 4. Course Colors

Offer 8 muted identifiers. These are for tiny dots/left rules/calendar chips, not full-page backgrounds.

Suggested semantic keys:
- blue
- teal
- green
- amber
- orange
- red
- violet
- slate

Store the key, not raw hex, so light/dark theme can map it appropriately.

## 5. Typography

Use platform system font. Do not bundle a custom font for MVP.

Scale:
- Screen title: 26 / 32, weight 700
- Large stat: 28 / 34, weight 700
- Section title: 17 / 22, weight 600
- Body: 15 / 21, weight 400
- Body strong: 15 / 21, weight 600
- Label: 13 / 18, weight 600
- Caption: 12 / 16, weight 400
- Numeric table value: 14 / 20, weight 500, tabular numbers when supported

Do not use more than 3 text sizes in one compact card/section.

## 6. Spacing

Base grid: 4px.

Preferred spacing:
- 4: tight inline gap
- 8: icon/text and compact vertical gap
- 12: row internal spacing
- 16: normal section/card padding
- 20: screen side padding on phones
- 24: section separation
- 32: large page separation

## 7. Radius / Borders

- input radius: 10
- button radius: 10
- small chip radius: 8
- data card radius: 12
- bottom navigation container: platform/native default where possible
- border: 1px

Avoid fully-pill controls except tiny filter chips/segmented choices.

## 8. Iconography

Use one outline icon family available cleanly in Expo.

Rules:
- 20–24px for navigation/action icons
- 16–18px inline
- icon + text for ambiguous actions
- never use emoji as UI icon

## 9. Main Navigation

Bottom tabs:

1. Home
2. Planner
3. Courses
4. Habits
5. Focus

Labels remain visible. Do not use icon-only tabs.

## 10. Home Screen

Layout:

```text
┌──────────────────────────────┐
│ Semester 3             ⚙     │
│ Jumat, 28 Agustus            │
│                              │
│ Estimasi IPS          3.54   │
│ IPK estimasi          3.41   │
│ 18 SKS terhitung             │
│──────────────────────────────│
│ Selanjutnya                  │
│ ● Basis Data                 │
│   13:00–14:40 · GKA 201      │
│──────────────────────────────│
│ Deadline terdekat            │
│ Struktur Data — Tugas 3      │
│ Besok, 23:59          Tinggi │
│──────────────────────────────│
│ Belajar minggu ini    245 mnt│
│ ▁ ▃ ▂ ▆ ▅ █ ▄                │
│ S  S  R  K  J  S  M          │
│──────────────────────────────│
│ Habit minggu ini       71%   │
│ 5 dari 7 target tercapai     │
│                              │
│ + Tugas   + Matkul   Fokus   │
└──────────────────────────────┘
```

Notes:
- no giant welcome banner
- use section separators instead of separate cards for everything
- IPS/IPK may share one restrained surface
- if IPK baseline is unavailable, hide that row rather than showing `--` everywhere

## 11. Planner Screen

Header:
- title `Planner`
- segmented control: `Jadwal | Tugas`
- Add button top-right or compact floating button bottom-right

### Jadwal

Group by day.

```text
Senin
08:00  ● Algoritma & Pemrograman
       08:00–09:40 · GKA 101

13:00  □ Belajar Kalkulus
       13:00–14:00 · Study
```

Use a vertical time rail only if implementation remains simple.
Otherwise a clean grouped list is preferred over a buggy calendar grid.

### Tugas

Filters:
`Semua  Hari ini  Mendatang  Selesai`

Task row:
- checkbox
- title
- course label + due date
- priority is a small text/icon indicator, not a huge colored chip

Swipe actions are optional, not required.

## 12. Courses Screen

Header:
- `Mata Kuliah`
- `+` action

Row:

```text
● Algoritma & Pemrograman
  3 SKS · Est. B / 3.0
                           >
```

If score estimate unavailable:
`3 SKS · Nilai belum cukup`

Do not show grade progress bars for every course by default.

## 13. Course Detail

Header:
- course name
- edit icon

Summary:
- code / lecturer / SKS
- next class
- estimated score + letter

Sections:
1. Nilai
2. Jadwal
3. Tugas terkait

### Grade component row

```text
UTS                       35%
68                        Edit
─────────────────────────────
UAS                       35%
Belum ada nilai           Edit
```

Footer summary:
- Bobot: `100%`
- Performa saat ini: `74.2`
- Estimasi akhir: `74.2`
- Estimasi mutu: `B (3.0)`

If weight != 100%:
show inline warning:
`Total bobot 90%. Lengkapi sampai 100% untuk estimasi akhir yang penuh.`

## 14. Add/Edit Course

Form order:
- Nama mata kuliah*
- Kode
- SKS*
- Dosen
- Ruangan default
- Warna
- Grade scale (collapsed advanced section)

Primary button fixed above safe-area bottom if keyboard behavior stays correct.
Otherwise place at natural form end.

## 15. Grade Scale Editor

Use a simple editable table/list:

```text
Nilai Mutu    Min. Nilai    Bobot
A             80            4.0
AB            75            3.5
B             70            3.0
...
```

Allow add/remove/reorder only if needed.
For MVP, editing numeric thresholds is enough.

## 16. Habits Screen

Top:
- `Study Habits`
- weekly progress `71%`

7-day graph:
- 7 vertical bars or 7 heat cells
- labels S S R K J S M
- current day may use accent outline

Habit row:

Check habit:
```text
○ Review materi
  Target harian · Streak 4 hari
```

Minutes habit:
```text
Belajar fokus
35 / 60 menit             +10
```

Do not use confetti.
Do not use aggressive red for missed habits.

## 17. Focus Screen

Focus should feel visually calm.

```text
Fokus

        24:18
      ─────────
  Algoritma & Pemrograman

 [ Pause ]   [ Selesai ]

Sesi hari ini
3 sesi · 75 menit
```

Timer presentation:
- large numeric countdown
- optional thin circular/linear progress indicator
- no glowing ring
- no animated gradient

Idle state:
- choose course (optional)
- duration label
- Start button

## 18. Settings

Use native settings list style.

Sections:
- Profil akademik
- Tampilan
- Pomodoro
- Data
- Tentang

Theme row:
- System
- Light
- Dark

Reset data is danger text, separated from normal actions.

## 19. Empty States

Empty states should be text-first and compact.

Pattern:
- title
- one sentence
- one action

Example:

`Belum ada mata kuliah`
`Tambah matkul semester ini biar jadwal dan nilai bisa mulai dilacak.`
`[Tambah mata kuliah]`

No illustration needed.

## 20. Loading States

Most SQLite reads should be fast.
Use:
- subtle activity indicator during initialization
- skeleton only if a screen truly needs it
- never fake a multi-second loading animation

## 21. Motion

Keep default platform navigation motion.
Optional:
- 150–200ms opacity/scale for checkbox completion
- progress bar interpolation

No bouncing cards, floating blobs, parallax, or page entrance choreography.

## 22. Responsive Behavior

Primary target: phones.

For tablets:
- cap content width around 720–800px where practical
- center forms/content
- do not stretch cards edge-to-edge across huge widths

## 23. Theme QA Checklist

Every screen must be checked for:
- background
- surface
- primary/secondary text
- borders
- selected state
- destructive state
- graph bars
- input placeholder
- disabled button
- navigation bar
- status bar appearance

No light-only hex values inside screen components.
