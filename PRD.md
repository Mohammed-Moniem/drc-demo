# DRC Sudan Payroll Management System

A cloud-based payroll management solution designed for organizational payroll processing with Sudan statutory compliance. **Now featuring full Arabic language support with RTL (Right-to-Left) layout.**

**Experience Qualities**:
1. **Professional** - Enterprise-grade interface that instills confidence in handling sensitive payroll data
2. **Efficient** - Streamlined workflows that minimize clicks and reduce processing time for payroll operations
3. **Transparent** - Clear visibility into calculations, deductions, and payroll status at every step
4. **Accessible** - Full bilingual support (English/Arabic) with proper RTL layout for Arabic users

**Complexity Level**: Complex Application (advanced functionality, accounts)
This system handles multi-role access, complex payroll calculations with statutory compliance, comprehensive reporting, audit trails, and employee self-service functionality requiring sophisticated state management and business logic. Additionally supports complete internationalization with Arabic language and RTL directional support.

## Essential Features

### 1. Authentication & Role-Based Access
- **Functionality**: Secure login with role-based permissions (ADMIN, HR, FINANCE, AUDITOR, EMPLOYEE)
- **Purpose**: Protect sensitive payroll data and ensure users only access appropriate features
- **Trigger**: Landing on application or accessing protected routes
- **Progression**: Login page → credentials entry → role validation → appropriate dashboard
- **Success criteria**: Users see only features permitted by their role; unauthorized access blocked

### 2. Employee Master Data Management
- **Functionality**: Comprehensive employee records with personal, job, bank, and statutory details
- **Purpose**: Maintain accurate employee information for payroll processing
- **Trigger**: HR navigates to Employees section
- **Progression**: Employee list → filters/search → view detail → edit/add employee → validation → save
- **Success criteria**: All employee data accurately captured; bulk import/export works; search/filter responsive

### 3. Payroll Processing Engine
- **Functionality**: Calculate monthly payroll with earnings, deductions, and Sudan statutory compliance
- **Purpose**: Automate complex payroll calculations accurately
- **Trigger**: HR/Finance creates new payroll run
- **Progression**: Select period → set FX rate → preview calculations → review items → approve → mark paid → export
- **Success criteria**: Calculations match statutory rules; allows corrections; status tracking works; exports generate correctly

### 4. Sudan Statutory Compliance
- **Functionality**: Apply PAYE (income tax), Social Insurance, and Zakat deductions per Sudan regulations
- **Purpose**: Ensure legal compliance with Sudan tax and social security laws
- **Trigger**: Automatically during payroll calculation
- **Progression**: Load statutory config → apply brackets/rates → calculate deductions → include in net pay
- **Success criteria**: Deductions mathematically correct; configurable rules; audit-ready reports

### 5. Reporting & Analytics
- **Functionality**: Comprehensive reports and visualizations for payroll, statutory, and cost analysis
- **Purpose**: Provide insights for decision-making and compliance reporting
- **Trigger**: User navigates to Reports section
- **Progression**: Select report type → apply filters → generate → view charts/tables → export
- **Success criteria**: Charts render correctly; exports work; data matches payroll runs; filters functional

### 6. Employee Self-Service Portal
- **Functionality**: Comprehensive employee portal with payslips, analytics, leave requests, and documents
- **Purpose**: Empower employees with transparent access to their pay information, career data, and self-service tools
- **Trigger**: Employee logs in
- **Progression**: Login → dashboard overview → tabs (payslips/analytics/leave/documents) → select item → view details → download/submit
- **Success criteria**: Employees see only their data; charts render correctly; leave requests submitted; documents downloadable; mobile-friendly; language toggle works
- **Sub-features**:
  - **Overview Dashboard**: YTD summaries, recent payslips, personal information at a glance
  - **Payslip History**: Complete payment history with detailed breakdowns and download option
  - **Analytics**: Salary trends (line chart), deductions breakdown (pie chart), YTD summary with full breakdown
  - **Time Off Management**: Submit leave requests (annual/sick/unpaid/emergency), track status, view history
  - **Document Center**: Access employment contracts, tax certificates, salary certificates, employment letters
  - **Language Toggle**: Switch between English and Arabic with RTL support

### 7. Audit Trail
- **Functionality**: Track all critical changes to employees, payroll, and settings
- **Purpose**: Maintain accountability and compliance audit requirements
- **Trigger**: Automatic on create/update/delete operations
- **Progression**: User action → capture details → log to audit store → viewable by auditors
- **Success criteria**: All critical actions logged; audit logs searchable; immutable records

### 8. Settings Management
- **Functionality**: Configure statutory rules, FX rates, and system settings
- **Purpose**: Allow flexibility for changing regulations and organizational needs
- **Trigger**: Admin navigates to Settings
- **Progression**: View current config → edit values → validate → confirm → save → audit log
- **Success criteria**: Changes persist; validation prevents errors; audit logged; affects calculations immediately

## Edge Case Handling

- **Zero salary employees**: Highlight in exception reports; allow with confirmation note
- **Mid-month hires/terminations**: Pro-rata calculation based on working days vs total days in month
- **Negative deductions**: Warn and require manual review before approval
- **Missing employee data**: Block payroll run until critical fields completed
- **Duplicate staff IDs**: Prevent during employee creation; validation error with clear message
- **Historical payroll modification**: Lock approved/paid runs; require admin override with audit trail
- **Invalid statutory config**: Validate ranges and rates before saving; show clear error messages
- **Large imports**: Show progress indicator; validate before commit; display detailed error report
- **Session expiry**: Graceful handling with auto-logout and message; preserve form data where possible
- **Concurrent edits**: Optimistic locking with conflict detection and user notification

## Design Direction

The design should feel professional, trustworthy, and efficient - balancing corporate formality with modern usability. Think enterprise finance software that's been humanized: clean layouts with breathing room, purposeful use of color to indicate status and actions, and a data-dense but organized interface that respects the user's cognitive load. Minimal but not sparse - every element serves the workflow.

## Color Selection

**Triadic (three equally spaced colors)** - Using a professional blue (trust/finance), amber (alerts/attention), and teal (success/approval) to create clear visual hierarchies while maintaining sophistication.

- **Primary Color**: Deep Blue (oklch(0.45 0.12 250)) - Conveys trust, stability, and professionalism essential for financial systems
- **Secondary Colors**: 
  - Slate Blue (oklch(0.55 0.08 250)) for backgrounds and subtle emphasis
  - Cool Gray (oklch(0.65 0.02 250)) for secondary text and borders
- **Accent Color**: Amber (oklch(0.75 0.15 75)) - Draws attention to important actions, pending states, and warnings
- **Foreground/Background Pairings**:
  - Background (White oklch(0.98 0 0)): Dark Gray text (oklch(0.25 0 0)) - Ratio 13.2:1 ✓
  - Card (Light Gray oklch(0.97 0 0)): Dark Gray text (oklch(0.25 0 0)) - Ratio 12.8:1 ✓
  - Primary (Deep Blue oklch(0.45 0.12 250)): White text (oklch(0.98 0 0)) - Ratio 8.5:1 ✓
  - Secondary (Slate Blue oklch(0.55 0.08 250)): White text (oklch(0.98 0 0)) - Ratio 5.2:1 ✓
  - Accent (Amber oklch(0.75 0.15 75)): Dark Gray text (oklch(0.25 0 0)) - Ratio 6.8:1 ✓
  - Muted (Light Slate oklch(0.92 0.02 250)): Medium Gray text (oklch(0.45 0 0)) - Ratio 5.5:1 ✓

## Font Selection

Typography should project competence and clarity - professional without being stuffy, highly legible for dense financial data. **Inter** for its excellent readability at small sizes and professional character, with clear distinction between similar characters (critical for numbers). Geometric proportions provide modern feel while maintaining formality.

- **Typographic Hierarchy**:
  - H1 (Page Titles): Inter SemiBold/32px/tight (-0.02em) - Dashboard headers, main page titles
  - H2 (Section Headers): Inter SemiBold/24px/tight (-0.01em) - Card titles, modal headers
  - H3 (Subsections): Inter Medium/18px/normal - Table headers, form section titles
  - Body (Primary): Inter Regular/14px/relaxed (1.6) - Main content, table cells, form labels
  - Body (Secondary): Inter Regular/13px/relaxed (1.5) - Helper text, descriptions
  - Caption (Metadata): Inter Medium/12px/normal - Status badges, table metadata, timestamps
  - Numbers (Financial): Inter Medium/14px/tabular-nums - Monetary values, IDs (monospaced digits)

## Animations

Motion should reinforce the system's reliability while providing helpful feedback - subtle and purposeful, never distracting from critical financial data. Emphasize state changes in payroll status, smooth data loading, and gentle confirmations that actions succeeded.

- **Purposeful Meaning**: 
  - Status changes (draft→approved→paid) use color transitions with subtle scale to convey progression
  - Success actions (save, approve) use gentle bounce to provide satisfying confirmation
  - Data loading uses skeleton screens that fade-in to maintain layout stability
  - Modals enter with slight vertical slide and fade to feel lightweight yet deliberate
  
- **Hierarchy of Movement**:
  1. Critical alerts and confirmations (approve payroll, delete employee) - immediate, attention-grabbing
  2. Status badges and action feedback - quick, reassuring
  3. Navigation and data updates - smooth, unobtrusive
  4. Decorative hover states - minimal, responsive

## Component Selection

- **Components**:
  - **Card**: Primary container for dashboard metrics, employee details, payroll summaries (add subtle shadow on hover)
  - **Table**: Employee lists, payroll items, audit logs (sticky headers, row hover highlights, sortable columns)
  - **Dialog**: Add/edit employee, confirm actions, import wizards (medium size, centered, backdrop blur)
  - **Select**: Filters, dropdowns for departments, locations, staff types (searchable for long lists)
  - **Input**: All form fields (clear focus states, integrated validation messages below field)
  - **Button**: Actions - use primary for main action, secondary for cancel, destructive for delete (consistent padding)
  - **Tabs**: Payroll detail views (summary/employees/exports), settings sections (smooth transition)
  - **Badge**: Status indicators, staff type labels (colored backgrounds matching status: amber=pending, teal=approved, blue=paid)
  - **Calendar/DatePicker**: Period selection for payroll runs
  - **Tooltip**: Contextual help on complex fields (statutory numbers, calculation explanations)
  - **Alert**: Validation errors, system messages (dismissible, color-coded by severity)
  - **Progress**: Payroll calculation, bulk imports (determinate when possible)
  
- **Customizations**:
  - **FinancialCard**: Custom card variant with large number display, trend indicator, and comparison metric
  - **StatusBadge**: Custom badge with icon + text + optional timestamp for payroll/ticket status
  - **DataTable with actions**: Enhanced table with inline action buttons, bulk selection, and quick filters
  - **PayrollSummaryPanel**: Custom component showing earnings/deductions breakdown with visual bar representation
  
- **States**:
  - **Buttons**: Default (solid primary), Hover (darken 10%), Active (darken 15% + subtle inset), Disabled (50% opacity, no pointer), Loading (spinner replaces text)
  - **Inputs**: Default (border gray-300), Focus (border primary + ring), Error (border destructive + red ring + message), Disabled (bg-muted, cursor-not-allowed), Success (border teal + green ring)
  - **Tables**: Row hover (bg-muted/30), Selected row (bg-primary/5 + left border accent), Loading (skeleton pulse), Empty (centered message + illustration)
  
- **Icon Selection**:
  - **Users/UsersThree**: Employee management, staff lists
  - **Money**: Payroll runs, salary fields
  - **Calculator**: Payroll calculation, statutory processing
  - **FileText**: Reports, documents, exports
  - **ChartBar**: Analytics, dashboard metrics
  - **Gear**: Settings, configuration
  - **Eye**: View details, preview
  - **PencilSimple**: Edit actions
  - **Trash**: Delete actions (use sparingly, confirm always)
  - **Download**: Export actions, download payslips
  - **Upload**: Import employees, overtime data
  - **CheckCircle**: Approved status, success states
  - **Clock**: Pending/in-review status, timestamps
  - **Warning**: Exceptions, validation warnings
  - **Lock**: Locked payroll runs, security features
  - **CaretDown/CaretUp**: Sorting, dropdowns, expand/collapse
  
- **Spacing**:
  - Section gaps: gap-8 (2rem)
  - Card internal padding: p-6 (1.5rem)
  - Form field spacing: gap-4 (1rem)
  - Button padding: px-4 py-2 (1rem x 0.5rem)
  - Table cell padding: px-4 py-3
  - Modal padding: p-6 with max-w-2xl
  - Dashboard grid: grid gap-6
  
- **Mobile**:
  - **Navigation**: Sidebar collapses to hamburger menu with slide-in drawer
  - **Tables**: Horizontal scroll with sticky first column OR transform to card list on <768px
  - **Dashboard**: Single column card stack on mobile, 2-column on tablet (768px+), 3-4 column on desktop (1024px+)
  - **Forms**: Full-width inputs on mobile, optimal 2-column layout on desktop for related fields
  - **Modals**: Full-screen on mobile (<640px), centered dialog on tablet+
  - **Charts**: Reduce complexity on mobile (fewer data points visible, horizontal scroll for line charts)
  - **Action buttons**: Float primary action (FAB) on mobile for quick access to "Add Employee" or "New Payroll Run"
