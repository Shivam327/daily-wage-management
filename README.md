# Seva Management App

A comprehensive local-first mobile application built with React Native and Expo for managing donations, pledges, and payments for seva (charity/service) organizations. The app provides complete tracking of donors, occasions, financial transactions, and expenses with offline-first SQLite storage.

## Overview

Seva Management App helps organizations track and manage their donation activities efficiently. It provides a complete solution for:

- **Donor Management**: Track donor information, contact details, and donation history
- **Occasion Management**: Manage recurring and one-time events/causes
- **Pledge Tracking**: Record and monitor donor commitments
- **Payment Processing**: Track received payments against pledges
- **Expense Management**: Record and track expenses for occasions
- **Financial Insights**: View summaries, trends, and analytics
- **Communication**: Send WhatsApp reminders to donors
- **Data Export**: Export data in CSV format for reporting

## Key Features

### 🏠 Home Screen

- Quick overview of current month's financial summary
- Recent activity feed
- Month-over-month comparison
- Collection percentage and insights
- Quick access to common actions

### 📅 Month View

- View payments organized by month
- Multiple view modes:
  - **By Donor**: Group payments by donor
  - **By Occasion**: Group payments by occasion with expense tracking
  - **Detailed**: Complete payment list with filters
- Filter by status (pending, partial, received)
- Sort by various criteria
- Export monthly data to CSV

### 👥 Donors Management

- Complete donor profiles with contact information
- Track all pledges and payments per donor
- Monthly summaries for each donor
- WhatsApp integration for reminders
- Import donors from device contacts
- Export donor payment history

### 🎯 Occasions Management

- Support for recurring and one-time occasions
- Track target amounts and progress
- Expense tracking per occasion
- Balance calculation (incoming - outgoing)
- View all-time and monthly summaries
- Manage pledges and payments per occasion

### 💰 Financial Tracking

- Real-time payment status tracking
- Automatic calculation of pending amounts
- Expense vs. income balance
- Status indicators (pending, partial, received)
- Monthly and all-time summaries

### 📊 Insights & Analytics

- Text-based insights (no heavy charting libraries)
- Monthly trends analysis
- Top donors and occasions
- Breakdown by donor and occasion
- Financial summaries

### 📤 Data Management

- **Export Options**:
  - All payments
  - Current month
  - Custom month selection
  - By donor
  - By occasion
- **Import Features**:
  - Import donors from device contacts
  - Backup/restore functionality (JSON)
- CSV export for external analysis

### 🔔 Communication

- WhatsApp integration for payment reminders
- Customizable message styles (short/detailed)
- Send reminders for pending payments
- Payment confirmation messages

### 🎨 User Experience

- Light and dark theme support
- System theme detection
- PIN lock security
- Intuitive navigation with bottom tabs
- Search and filter capabilities
- Responsive design

## Technology Stack

- **Framework**: React Native with Expo SDK 54
- **Language**: TypeScript
- **State Management**: Zustand
- **Database**: SQLite (expo-sqlite)
- **Navigation**: React Navigation (Stack & Bottom Tabs)
- **UI Components**: Custom design system
- **Date Handling**: date-fns
- **Storage**: Local SQLite database

## Getting Started

### Prerequisites

- Node.js (v18 or later)
- npm or yarn
- Expo CLI
- Android Studio (for Android development)
- Xcode (for iOS development, macOS only)

### Installation

1. Clone the repository:

```bash
git clone <repository-url>
cd contractor-flow
```

2. Install dependencies:

```bash
npm install
```

3. Start the development server:

```bash
npm start
# or
npx expo start
```

4. Run on your device:
   - **Android**: Press `a` or scan QR code with Expo Go app
   - **iOS**: Press `i` or scan QR code with Camera app (iOS)

### Development Commands

```bash
# Start Expo development server
npm start

# Start with Android
npm run android

# Start with iOS
npm run ios

# Start with web
npm run web

# Clear Metro bundler cache
npx expo start -c
```

## Project Structure

```
contractor-flow/
├── src/
│   ├── components/          # Reusable UI components
│   │   ├── AppButton.tsx
│   │   ├── AppChip.tsx
│   │   ├── AppModal.tsx
│   │   └── ...
│   ├── screens/            # Screen components
│   │   ├── Home/
│   │   ├── Donors/
│   │   ├── Occasions/
│   │   ├── Month/
│   │   ├── Insights/
│   │   ├── Settings/
│   │   └── More/
│   ├── repositories/       # Data access layer
│   ├── services/           # Business logic
│   ├── models/             # TypeScript type definitions
│   ├── navigation/         # Navigation setup
│   ├── store/              # Zustand state management
│   ├── db/                 # Database migrations
│   └── utils/              # Utility functions
├── assets/                 # Images and static assets
├── app.json                # Expo configuration
├── package.json
└── README.md
```

## Core Concepts

### Donors

Donors are individuals or organizations who make donations. Each donor has:

- Name and contact information
- Phone number (for WhatsApp integration)
- Notes
- Status (active/inactive)
- Associated pledges and payments

### Occasions

Occasions represent events or causes for which donations are collected:

- **Recurring**: Regular events (monthly, yearly, etc.)
- **One-time**: Single events with specific dates
- Can have target amounts
- Track expenses separately

### Pledges

Pledges are commitments from donors to contribute to occasions:

- Expected amount
- Recurring or one-time
- Linked to specific donor and occasion

### Payments

Payments are actual received amounts:

- Linked to pledges
- Tracked by month
- Status: pending, partial, or received
- Can include notes and received date

### Expenses

Expenses track money spent for occasions:

- Amount and description
- Date and month tracking
- Used to calculate net balance (income - expenses)

## Data Flow

1. **Create Occasion** → Define the cause/event
2. **Add Donors** → Register contributors
3. **Create Pledges** → Link donors to occasions with expected amounts
4. **Record Payments** → Track received amounts monthly
5. **Track Expenses** → Record spending for occasions
6. **View Insights** → Analyze financial data and trends

## Security & Privacy

- **Local Storage**: All data stored locally in SQLite
- **PIN Lock**: Optional PIN protection for app access
- **No Cloud Sync**: Data remains on device (unless exported)
- **Backup**: Manual backup/restore via JSON export

## Export & Backup

The app provides multiple export options:

- **CSV Export**: For spreadsheet analysis
  - All payments
  - Monthly reports
  - Donor-wise reports
  - Occasion-wise reports
- **JSON Backup**: Complete data backup/restore
- **Contact Import**: Import donors from device contacts

## WhatsApp Integration

- Send payment reminders to donors
- Customizable message templates
- Automatic pending amount calculation
- Payment confirmation messages

## Theme Support

- Light theme
- Dark theme
- System theme (follows device settings)
- Consistent design system across all screens

## Contributing

This is a private project. For questions or issues, please contact the maintainer.

## License

Private - All rights reserved

## Support

For build and deployment instructions, see [BUILD.md](./BUILD.md)

---

**Version**: 1.0.0  
**Expo SDK**: 54  
**React Native**: 0.81.5
