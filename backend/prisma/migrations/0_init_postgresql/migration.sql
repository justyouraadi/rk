-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "AdminRole" AS ENUM ('SUPER_ADMIN', 'ADMIN', 'MEMBER');

-- CreateEnum
CREATE TYPE "EntityStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'DRAFT', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "ProductStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'DRAFT', 'ARCHIVED', 'OUT_OF_STOCK', 'COMING_SOON');

-- CreateEnum
CREATE TYPE "ServiceCategory" AS ENUM ('PRINTING', 'BRANDING', 'PACKAGING', 'PROMOTIONAL');

-- CreateEnum
CREATE TYPE "PriceType" AS ENUM ('FIXED', 'TIERED', 'PER_UNIT', 'CUSTOM', 'STARTING_PRICE', 'FIXED_PRICE', 'CUSTOM_QUOTE');

-- CreateEnum
CREATE TYPE "LeadStatus" AS ENUM ('NEW', 'CONTACTED', 'REQUIREMENT_RECEIVED', 'QUOTED', 'QUOTE_SENT', 'IN_PROGRESS', 'FOLLOW_UP', 'CONVERTED', 'REJECTED', 'LOST');

-- CreateEnum
CREATE TYPE "LeadSource" AS ENUM ('WEBSITE', 'INSTAGRAM', 'FACEBOOK', 'META_ADS', 'WHATSAPP', 'PHONE', 'DIRECT', 'GOOGLE', 'REFERRAL', 'WALK_IN');

-- CreateEnum
CREATE TYPE "Priority" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'URGENT');

-- CreateEnum
CREATE TYPE "QuotationStatus" AS ENUM ('DRAFT', 'SENT', 'VIEWED', 'ACCEPTED', 'REJECTED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "OrderStatus" AS ENUM ('PLACED', 'NEW', 'ARTWORK_PENDING', 'DESIGN_PENDING', 'DESIGNING', 'DESIGN_IN_PROGRESS', 'DESIGN_APPROVAL', 'PRINTING', 'FINISHING', 'QUALITY_CHECK', 'PACKING', 'READY', 'DISPATCHED', 'DELIVERED', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'PARTIAL', 'PAID', 'REFUNDED');

-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('UPI', 'BANK_TRANSFER', 'CASH', 'CHEQUE', 'CARD', 'ONLINE');

-- CreateEnum
CREATE TYPE "TransactionStatus" AS ENUM ('PENDING', 'SUCCESS', 'FAILED', 'REFUNDED');

-- CreateEnum
CREATE TYPE "PortfolioCategory" AS ENUM ('PRINTING', 'BRANDING', 'PACKAGING', 'CORPORATE', 'EVENTS', 'PROMOTIONAL', 'CAMPAIGN');

-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('MESSAGE', 'LEAD', 'ORDER', 'PAYMENT', 'SYSTEM');

-- CreateEnum
CREATE TYPE "NotificationAudience" AS ENUM ('ADMIN', 'USER', 'ALL');

-- CreateEnum
CREATE TYPE "ImportJobStatus" AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED');

-- CreateEnum
CREATE TYPE "VendorStatus" AS ENUM ('PENDING', 'ACTIVE', 'SUSPENDED', 'REJECTED');

-- CreateEnum
CREATE TYPE "VendorTier" AS ENUM ('SILVER', 'GOLD', 'PLATINUM', 'STANDARD');

-- CreateEnum
CREATE TYPE "VendorStaffRole" AS ENUM ('MANAGER', 'OPERATOR', 'ACCOUNTANT');

-- CreateEnum
CREATE TYPE "VendorOrderStage" AS ENUM ('PLACED', 'FILE_CHECK', 'DESIGN_APPROVAL', 'PRINTING', 'LAMINATION', 'CUTTING', 'PACKING', 'READY', 'DISPATCHED', 'DELIVERED', 'CANCELLED', 'REPRINT');

-- CreateEnum
CREATE TYPE "WalletTxType" AS ENUM ('CREDIT', 'DEBIT', 'REFUND', 'ADJUSTMENT');

-- CreateEnum
CREATE TYPE "WalletTxStatus" AS ENUM ('PENDING', 'SUCCESS', 'FAILED');

-- CreateEnum
CREATE TYPE "NoteType" AS ENUM ('CREDIT_NOTE', 'DEBIT_NOTE');

-- CreateEnum
CREATE TYPE "ComplaintType" AS ENUM ('REPRINT', 'QUALITY', 'DELAY', 'BILLING', 'OTHER');

-- CreateEnum
CREATE TYPE "ComplaintStatus" AS ENUM ('OPEN', 'IN_REVIEW', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'REJECTED');

-- CreateEnum
CREATE TYPE "FranchiseStatus" AS ENUM ('PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED');

-- CreateTable
CREATE TABLE "admins" (
    "id" TEXT NOT NULL,
    "name" TEXT,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "phone" TEXT,
    "role" "AdminRole" NOT NULL DEFAULT 'ADMIN',
    "profilePicture" TEXT,
    "settings" JSONB,
    "status" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "admins_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "name" TEXT,
    "email" TEXT,
    "password" TEXT,
    "phone" TEXT,
    "profilePicture" TEXT,
    "status" BOOLEAN NOT NULL DEFAULT true,
    "company" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "services" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "category" "ServiceCategory" NOT NULL,
    "industries" JSONB,
    "short_description" TEXT,
    "description" TEXT,
    "benefits" JSONB,
    "options" JSONB,
    "sizes" JSONB,
    "materials" JSONB,
    "finishing" JSONB,
    "starting_price" DOUBLE PRECISION,
    "image_url" TEXT,
    "gallery" JSONB,
    "faqs" JSONB,
    "status" "EntityStatus" NOT NULL DEFAULT 'ACTIVE',
    "is_featured" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "seo_title" TEXT,
    "seo_description" TEXT,
    "seo_keywords" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "services_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "industries" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "short_description" TEXT,
    "description" TEXT,
    "image_url" TEXT,
    "icon" TEXT,
    "accent_color" TEXT,
    "status" "EntityStatus" NOT NULL DEFAULT 'ACTIVE',
    "is_featured" BOOLEAN NOT NULL DEFAULT false,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "product_count" INTEGER NOT NULL DEFAULT 0,
    "seo_title" TEXT,
    "seo_description" TEXT,
    "seo_keywords" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "industries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "categories" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "parent_id" TEXT,
    "industry_id" TEXT,
    "description" TEXT,
    "image_url" TEXT,
    "status" "EntityStatus" NOT NULL DEFAULT 'ACTIVE',
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "products" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "sku" TEXT,
    "category" "ServiceCategory",
    "category_id" TEXT,
    "category_ids" JSONB,
    "sub_category_id" TEXT,
    "industries" JSONB,
    "description" TEXT,
    "short_description" TEXT,
    "specifications" TEXT,
    "key_benefits" JSONB,
    "use_cases" JSONB,
    "size" TEXT,
    "material" TEXT,
    "finishing" TEXT,
    "gsm" TEXT,
    "printing_type" TEXT,
    "production_time" TEXT,
    "sizes" JSONB,
    "materials" JSONB,
    "finishings" JSONB,
    "quantity_options" JSONB,
    "options" JSONB,
    "variants" JSONB,
    "price_type" "PriceType" DEFAULT 'FIXED',
    "pricing_unit" TEXT DEFAULT 'piece',
    "custom_pricing" BOOLEAN NOT NULL DEFAULT false,
    "price_tiers" JSONB,
    "starting_price" DOUBLE PRECISION,
    "min_order_quantity" INTEGER DEFAULT 1,
    "moq" INTEGER DEFAULT 1,
    "is_popular" BOOLEAN NOT NULL DEFAULT false,
    "is_featured" BOOLEAN NOT NULL DEFAULT false,
    "status" "ProductStatus" NOT NULL DEFAULT 'ACTIVE',
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "image_url" TEXT,
    "gallery" JSONB,
    "alt_text" TEXT,
    "seo_title" TEXT,
    "seo_description" TEXT,
    "seo_keywords" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "leads" (
    "id" TEXT NOT NULL,
    "lead_id" TEXT,
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "whatsapp" TEXT,
    "email" TEXT,
    "business_name" TEXT,
    "location" TEXT,
    "requirement" TEXT,
    "service" TEXT,
    "product" TEXT,
    "product_id" TEXT,
    "industry" TEXT,
    "category" TEXT,
    "variant" TEXT,
    "quantity" TEXT,
    "size" TEXT,
    "material" TEXT,
    "finishing" TEXT,
    "expected_date" TEXT,
    "status" "LeadStatus" NOT NULL DEFAULT 'NEW',
    "source" "LeadSource" DEFAULT 'WEBSITE',
    "priority" "Priority" DEFAULT 'MEDIUM',
    "notes" JSONB,
    "estimated_value" DOUBLE PRECISION,
    "assigned_to" TEXT,
    "customer_id" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "leads_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quotations" (
    "id" TEXT NOT NULL,
    "quotation_number" TEXT NOT NULL,
    "lead_id" TEXT,
    "customer_id" TEXT,
    "customer_name" TEXT NOT NULL,
    "customer_phone" TEXT,
    "customer_email" TEXT,
    "items" JSONB NOT NULL,
    "subtotal" DOUBLE PRECISION NOT NULL,
    "discount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "gst_percent" DOUBLE PRECISION NOT NULL DEFAULT 18,
    "gst_amount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "delivery_charges" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "other_charges" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "total_amount" DOUBLE PRECISION NOT NULL,
    "status" "QuotationStatus" NOT NULL DEFAULT 'DRAFT',
    "valid_until" TEXT,
    "notes" TEXT,
    "terms" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "quotations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "orders" (
    "id" TEXT NOT NULL,
    "order_number" TEXT NOT NULL,
    "user_id" TEXT,
    "customer_id" TEXT,
    "customer_name" TEXT NOT NULL,
    "customer_phone" TEXT,
    "customer_email" TEXT,
    "lead_id" TEXT,
    "quotation_id" TEXT,
    "items" JSONB NOT NULL,
    "total_amount" DOUBLE PRECISION NOT NULL,
    "paid_amount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "pending_amount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "payment_status" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
    "order_status" "OrderStatus" NOT NULL DEFAULT 'PLACED',
    "status" TEXT,
    "status_history" JSONB,
    "priority" "Priority" DEFAULT 'MEDIUM',
    "delivery_date" TEXT,
    "shipping_address" TEXT,
    "tracking_id" TEXT,
    "courier_name" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payments" (
    "id" TEXT NOT NULL,
    "payment_id" TEXT,
    "payment_number" TEXT,
    "order_id" TEXT,
    "order_number" TEXT,
    "customer_id" TEXT,
    "customer_name" TEXT,
    "amount" DOUBLE PRECISION NOT NULL,
    "method" TEXT,
    "payment_method" "PaymentMethod" DEFAULT 'UPI',
    "transaction_ref" TEXT,
    "status" "TransactionStatus" NOT NULL DEFAULT 'SUCCESS',
    "note" TEXT,
    "paid_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reviews" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "business" TEXT,
    "photo_url" TEXT,
    "rating" INTEGER NOT NULL DEFAULT 5,
    "review" TEXT NOT NULL,
    "is_approved" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "reviews_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "blog_posts" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "category" TEXT DEFAULT 'Printing Tips',
    "author" TEXT DEFAULT 'RK Printers',
    "featured_image" TEXT,
    "content" TEXT NOT NULL,
    "seo_title" TEXT,
    "seo_description" TEXT,
    "publish_date" TEXT,
    "is_published" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "blog_posts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "offers" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "image_url" TEXT,
    "discount" TEXT,
    "starting_price" DOUBLE PRECISION,
    "valid_from" TEXT,
    "valid_until" TEXT,
    "cta_text" TEXT DEFAULT 'GET A QUOTE',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "offers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "portfolio_items" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "category" "PortfolioCategory" NOT NULL,
    "client" TEXT,
    "date" TEXT,
    "image_url" TEXT NOT NULL,
    "gallery" JSONB,
    "is_featured" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "portfolio_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "media_items" (
    "id" TEXT NOT NULL,
    "filename" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "file_type" TEXT,
    "file_size" INTEGER,
    "dimensions" TEXT,
    "type" TEXT DEFAULT 'OTHER',
    "linked_id" TEXT,
    "alt_text" TEXT,
    "tags" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "media_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customers" (
    "id" TEXT NOT NULL,
    "customer_id" TEXT,
    "name" TEXT NOT NULL,
    "email" TEXT,
    "phone" TEXT NOT NULL,
    "whatsapp" TEXT,
    "business_name" TEXT,
    "address" TEXT,
    "gstin" TEXT,
    "gst_number" TEXT,
    "status" "EntityStatus" NOT NULL DEFAULT 'ACTIVE',
    "total_orders" INTEGER NOT NULL DEFAULT 0,
    "total_spent" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "total_revenue" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "customers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "type" "NotificationType" NOT NULL DEFAULT 'SYSTEM',
    "audience" "NotificationAudience" NOT NULL DEFAULT 'ADMIN',
    "is_read" BOOLEAN NOT NULL DEFAULT false,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "import_jobs" (
    "id" TEXT NOT NULL,
    "file_name" TEXT NOT NULL,
    "entity_type" TEXT NOT NULL,
    "mode" TEXT NOT NULL DEFAULT 'UPSERT',
    "total_rows" INTEGER NOT NULL DEFAULT 0,
    "created" INTEGER NOT NULL DEFAULT 0,
    "updated" INTEGER NOT NULL DEFAULT 0,
    "skipped" INTEGER NOT NULL DEFAULT 0,
    "errors_count" INTEGER NOT NULL DEFAULT 0,
    "status" "ImportJobStatus" NOT NULL DEFAULT 'COMPLETED',
    "error_report_url" TEXT,
    "summary" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "import_jobs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inventory_items" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'PAPER',
    "current_stock" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "minimum_stock" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "unit" TEXT DEFAULT 'pcs',
    "supplier" TEXT,
    "purchase_cost" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "inventory_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vendors" (
    "id" TEXT NOT NULL,
    "vendor_code" TEXT NOT NULL,
    "business_name" TEXT NOT NULL,
    "owner_name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "gst_number" TEXT,
    "pan_number" TEXT,
    "aadhaar_number" TEXT,
    "kyc_doc_type" TEXT,
    "kyc_doc_url" TEXT,
    "kyc_status" TEXT NOT NULL DEFAULT 'PENDING',
    "kyc_notes" TEXT,
    "address" TEXT,
    "city" TEXT,
    "state" TEXT,
    "pincode" TEXT,
    "status" "VendorStatus" NOT NULL DEFAULT 'PENDING',
    "tier" "VendorTier" NOT NULL DEFAULT 'SILVER',
    "wallet_balance" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "low_balance_threshold" DOUBLE PRECISION NOT NULL DEFAULT 1000,
    "profile_image" TEXT,
    "sms_credits" INTEGER NOT NULL DEFAULT 100,
    "shop_licence_expires_at" TIMESTAMP(3),
    "invoice_prefix" TEXT NOT NULL DEFAULT 'VINV',
    "invoice_footer" TEXT,
    "invoice_business_name" TEXT,
    "invoice_gst" TEXT,
    "invoice_address" TEXT,
    "total_orders_count" INTEGER NOT NULL DEFAULT 0,
    "total_spent" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "rejection_reason" TEXT,
    "reset_otp" TEXT,
    "reset_otp_expiry" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "vendors_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vendor_staff" (
    "id" TEXT NOT NULL,
    "vendor_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "password" TEXT NOT NULL,
    "role" "VendorStaffRole" NOT NULL DEFAULT 'OPERATOR',
    "permissions" JSONB,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "vendor_staff_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vendor_product_rates" (
    "id" TEXT NOT NULL,
    "product_id" TEXT,
    "product_name" TEXT NOT NULL,
    "category_name" TEXT NOT NULL,
    "sub_category_name" TEXT,
    "variant" TEXT,
    "size" TEXT,
    "gsm" TEXT,
    "lamination" TEXT,
    "sides" TEXT NOT NULL DEFAULT 'SINGLE',
    "moq" INTEGER NOT NULL DEFAULT 100,
    "turnaround_days" INTEGER NOT NULL DEFAULT 2,
    "tier" "VendorTier",
    "vendor_id" TEXT,
    "base_price" DOUBLE PRECISION NOT NULL,
    "gst_percent" DOUBLE PRECISION NOT NULL DEFAULT 18,
    "quantity_slabs" JSONB,
    "allowed_gsm" JSONB,
    "allowed_laminations" JSONB,
    "allowed_sides" JSONB,
    "gsm_addons" JSONB,
    "lamination_addons" JSONB,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "vendor_product_rates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vendor_orders" (
    "id" TEXT NOT NULL,
    "jobsheet_no" TEXT NOT NULL,
    "vendor_id" TEXT NOT NULL,
    "created_by_staff_id" TEXT,
    "party_name" TEXT,
    "category_name" TEXT NOT NULL,
    "sub_category_name" TEXT,
    "product_id" TEXT,
    "product_name" TEXT NOT NULL,
    "variant" TEXT,
    "size" TEXT,
    "paper_gsm" TEXT,
    "lamination" TEXT,
    "sides" TEXT NOT NULL DEFAULT 'SINGLE',
    "quantity" INTEGER NOT NULL DEFAULT 100,
    "unit_rate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "subtotal" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "gst_percent" DOUBLE PRECISION NOT NULL DEFAULT 18,
    "gst_amount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "total_amount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "privacy_packing" BOOLEAN NOT NULL DEFAULT false,
    "design_file_url" TEXT,
    "design_file_name" TEXT,
    "delivery_address" TEXT,
    "cancel_reason" TEXT,
    "notes" TEXT,
    "stage" "VendorOrderStage" NOT NULL DEFAULT 'PLACED',
    "timeline" JSONB,
    "press_branch" TEXT,
    "courier_name" TEXT,
    "tracking_number" TEXT,
    "tracking_url" TEXT,
    "expected_delivery" TIMESTAMP(3),
    "is_reprint" BOOLEAN NOT NULL DEFAULT false,
    "parent_order_id" TEXT,
    "invoice_number" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "vendor_orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "wallet_transactions" (
    "id" TEXT NOT NULL,
    "tx_code" TEXT NOT NULL,
    "vendor_id" TEXT NOT NULL,
    "type" "WalletTxType" NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "balance_before" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "balance_after" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "status" "WalletTxStatus" NOT NULL DEFAULT 'SUCCESS',
    "reference_type" TEXT NOT NULL DEFAULT 'ADMIN_ADJUST',
    "reference_id" TEXT,
    "razorpay_order_id" TEXT,
    "razorpay_payment_id" TEXT,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "wallet_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vendor_notes" (
    "id" TEXT NOT NULL,
    "note_number" TEXT NOT NULL,
    "vendor_id" TEXT NOT NULL,
    "order_id" TEXT,
    "type" "NoteType" NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "gst_amount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "reason" TEXT NOT NULL,
    "issued_by" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "vendor_notes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vendor_complaints" (
    "id" TEXT NOT NULL,
    "ticket_no" TEXT NOT NULL,
    "vendor_id" TEXT NOT NULL,
    "order_id" TEXT,
    "jobsheet_no" TEXT,
    "type" "ComplaintType" NOT NULL DEFAULT 'REPRINT',
    "subject" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "attachment_url" TEXT,
    "status" "ComplaintStatus" NOT NULL DEFAULT 'OPEN',
    "assigned_department" TEXT,
    "assigned_officer" TEXT,
    "admin_reply" TEXT,
    "resolution_note" TEXT,
    "rating" INTEGER,
    "feedback" TEXT,
    "timeline" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "vendor_complaints_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vendor_franchise_applications" (
    "id" TEXT NOT NULL,
    "application_no" TEXT NOT NULL,
    "vendor_id" TEXT NOT NULL,
    "business_name" TEXT NOT NULL,
    "contact_name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "address" TEXT,
    "space_sqft" TEXT,
    "investment_budget" TEXT,
    "existing_machines" TEXT,
    "experience_years" TEXT,
    "notes" TEXT,
    "status" "FranchiseStatus" NOT NULL DEFAULT 'PENDING',
    "admin_remarks" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "vendor_franchise_applications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vendor_announcements" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "type" TEXT NOT NULL DEFAULT 'ANNOUNCEMENT',
    "banner_url" TEXT,
    "link_url" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "vendor_announcements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vendor_training_videos" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'Getting Started',
    "video_url" TEXT NOT NULL,
    "thumbnail_url" TEXT,
    "duration" TEXT,
    "description" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "vendor_training_videos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vendor_support_directory" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "designation" TEXT,
    "phone" TEXT,
    "whatsapp" TEXT,
    "email" TEXT,
    "working_hours" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "vendor_support_directory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vendor_nearby_printers" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "address" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "machines" TEXT,
    "specialties" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "vendor_nearby_printers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vendor_shop_categories" (
    "id" TEXT NOT NULL,
    "vendor_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "vendor_shop_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vendor_shop_products" (
    "id" TEXT NOT NULL,
    "vendor_id" TEXT NOT NULL,
    "category_id" TEXT,
    "name" TEXT NOT NULL,
    "unit" TEXT NOT NULL DEFAULT 'pcs',
    "rate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "gst_percent" DOUBLE PRECISION NOT NULL DEFAULT 18,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "vendor_shop_products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vendor_shop_orders" (
    "id" TEXT NOT NULL,
    "vendor_id" TEXT NOT NULL,
    "jobsheet_no" TEXT NOT NULL,
    "customer_name" TEXT NOT NULL,
    "customer_phone" TEXT,
    "customer_email" TEXT,
    "items" JSONB NOT NULL,
    "subtotal" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "gst_amount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "total_amount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "paid_amount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "vendor_shop_orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vendor_system_settings" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "notification_settings" JSONB,
    "franchise_info" JSONB,
    "default_gst_percent" DOUBLE PRECISION NOT NULL DEFAULT 18,
    "default_low_balance" DOUBLE PRECISION NOT NULL DEFAULT 1000,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "vendor_system_settings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "admins_email_key" ON "admins"("email");

-- CreateIndex
CREATE UNIQUE INDEX "admins_phone_key" ON "admins"("phone");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "users_phone_key" ON "users"("phone");

-- CreateIndex
CREATE UNIQUE INDEX "services_slug_key" ON "services"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "industries_slug_key" ON "industries"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "categories_slug_key" ON "categories"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "products_slug_key" ON "products"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "leads_lead_id_key" ON "leads"("lead_id");

-- CreateIndex
CREATE UNIQUE INDEX "quotations_quotation_number_key" ON "quotations"("quotation_number");

-- CreateIndex
CREATE UNIQUE INDEX "orders_order_number_key" ON "orders"("order_number");

-- CreateIndex
CREATE UNIQUE INDEX "payments_payment_id_key" ON "payments"("payment_id");

-- CreateIndex
CREATE UNIQUE INDEX "payments_payment_number_key" ON "payments"("payment_number");

-- CreateIndex
CREATE UNIQUE INDEX "blog_posts_slug_key" ON "blog_posts"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "customers_customer_id_key" ON "customers"("customer_id");

-- CreateIndex
CREATE UNIQUE INDEX "vendors_vendor_code_key" ON "vendors"("vendor_code");

-- CreateIndex
CREATE UNIQUE INDEX "vendors_email_key" ON "vendors"("email");

-- CreateIndex
CREATE UNIQUE INDEX "vendors_phone_key" ON "vendors"("phone");

-- CreateIndex
CREATE UNIQUE INDEX "vendor_staff_email_key" ON "vendor_staff"("email");

-- CreateIndex
CREATE UNIQUE INDEX "vendor_orders_jobsheet_no_key" ON "vendor_orders"("jobsheet_no");

-- CreateIndex
CREATE UNIQUE INDEX "wallet_transactions_tx_code_key" ON "wallet_transactions"("tx_code");

-- CreateIndex
CREATE UNIQUE INDEX "vendor_notes_note_number_key" ON "vendor_notes"("note_number");

-- CreateIndex
CREATE UNIQUE INDEX "vendor_complaints_ticket_no_key" ON "vendor_complaints"("ticket_no");

-- CreateIndex
CREATE UNIQUE INDEX "vendor_franchise_applications_application_no_key" ON "vendor_franchise_applications"("application_no");

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vendor_staff" ADD CONSTRAINT "vendor_staff_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "vendors"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vendor_orders" ADD CONSTRAINT "vendor_orders_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "vendors"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wallet_transactions" ADD CONSTRAINT "wallet_transactions_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "vendors"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vendor_notes" ADD CONSTRAINT "vendor_notes_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "vendors"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vendor_complaints" ADD CONSTRAINT "vendor_complaints_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "vendors"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vendor_franchise_applications" ADD CONSTRAINT "vendor_franchise_applications_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "vendors"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vendor_shop_categories" ADD CONSTRAINT "vendor_shop_categories_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "vendors"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vendor_shop_products" ADD CONSTRAINT "vendor_shop_products_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "vendors"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vendor_shop_products" ADD CONSTRAINT "vendor_shop_products_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "vendor_shop_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vendor_shop_orders" ADD CONSTRAINT "vendor_shop_orders_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "vendors"("id") ON DELETE CASCADE ON UPDATE CASCADE;

