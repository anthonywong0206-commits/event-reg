import { z } from "zod";

const optionalEmailSchema = z.preprocess(
  (value) => {
    if (value === null || value === undefined) return null;
    if (typeof value !== "string") return value;
    const trimmed = value.trim();
    return trimmed.length ? trimmed : null;
  },
  z.email("請輸入有效電郵地址").max(160).nullable(),
);

const optionalTrimmedString = (max: number) => z.preprocess(
  (value) => {
    if (value === null || value === undefined) return null;
    if (typeof value !== "string") return value;
    const trimmed = value.trim();
    return trimmed.length ? trimmed : null;
  },
  z.string().max(max).nullable(),
);

const optionalUrlSchema = z.preprocess(
  (value) => {
    if (value === null || value === undefined) return null;
    if (typeof value !== "string") return value;
    const trimmed = value.trim();
    return trimmed.length ? trimmed : null;
  },
  z.url("請輸入有效的外部連結網址（需以 http:// 或 https:// 開始）").max(1000).refine((value) => /^https?:\/\//i.test(value), "外部連結網址必須以 http:// 或 https:// 開始").nullable(),
);

export const registrationSchema = z.object({
  eventId: z.uuid("活動資料無效"),
  sessionId: z.uuid("請選擇有效活動時段").nullable().optional(),
  sessionIds: z.array(z.uuid("請選擇有效活動時段")).max(50).optional().default([]),
  fullName: z.string().trim().min(2, "請輸入姓名").max(80),
  email: optionalEmailSchema,
  phone: z.string().trim().min(8, "請輸入聯絡電話").max(30),
  method: z.enum(["online", "in_person"]),
  notes: z.string().trim().max(500).optional().default(""),
  customAnswers: z.record(z.string(), z.union([z.string().max(2000), z.array(z.string().max(500)).max(50)])).optional().default({}),
  consent: z.literal(true, { error: "請同意個人資料收集聲明" }),
  website: z.string().max(0).optional().default(""),
});

const eventSessionSchema = z.object({
  id: z.uuid().optional(),
  session_date: z.string().min(10),
  start_at: z.iso.datetime(),
  end_at: z.iso.datetime(),
  capacity: z.coerce.number().int().min(1).max(100000),
  sort_order: z.coerce.number().int().min(0).default(0),
  is_active: z.boolean().default(true),
  sub_activity_name: z.string().trim().max(160).nullable().optional(),
  sub_activity_key: z.string().trim().max(120).nullable().optional(),
  registration_cutoff_at: z.iso.datetime().nullable().optional(),
  deadline_rule: z.enum(["global","day_before","hours_12","hours_6","custom_hours","fixed"]).default("global"),
  deadline_offset_hours: z.coerce.number().min(0.25).max(8760).nullable().optional(),
}).refine((data) => new Date(data.end_at) > new Date(data.start_at), { message: "時段結束時間必須遲於開始時間", path: ["end_at"] });


const subActivitySessionSchema = z.object({
  registration_cutoff_at: z.iso.datetime().nullable().optional(),
  deadline_rule: z.enum(["global","day_before","hours_12","hours_6","custom_hours","fixed"]).default("global"),
  deadline_offset_hours: z.coerce.number().min(0.25).max(8760).nullable().optional(),
  id: z.uuid(),
  session_date: z.string().min(10),
  start_at: z.iso.datetime(),
  end_at: z.iso.datetime(),
  capacity: z.coerce.number().int().min(1).max(100000),
  sort_order: z.coerce.number().int().min(0).default(0),
  is_active: z.boolean().default(true),
}).refine((data) => new Date(data.end_at) > new Date(data.start_at), { message: "時段結束時間必須遲於開始時間", path: ["end_at"] });

const subActivitySchema = z.object({
  id: z.uuid(),
  name: z.string().trim().min(1, "請輸入子活動名稱").max(160),
  sort_order: z.coerce.number().int().min(0).default(0),
  is_active: z.boolean().default(true),
  overlap_exempt: z.boolean().default(false),
  sessions: z.array(subActivitySessionSchema).max(200).default([]),
});

const customRegistrationFieldSchema = z.object({
  id: z.string().trim().min(1).max(80),
  label: z.string().trim().min(1, "自訂欄目必須輸入標題").max(120),
  type: z.enum(["short_text", "long_text", "single_choice", "multiple_choice", "select"]),
  required: z.boolean().default(false),
  options: z.array(z.string().trim().min(1).max(120)).max(30).optional().default([]),
}).superRefine((field, context) => {
  if (["single_choice", "multiple_choice", "select"].includes(field.type) && field.options.length < 2) {
    context.addIssue({ code: "custom", path: ["options"], message: `「${field.label}」最少需要兩個選項` });
  }
});

export const eventSchema = z
  .object({
    title: z.string().trim().min(2, "請輸入活動名稱").max(160),
    slug: z
      .string()
      .trim()
      .min(2)
      .max(120)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug 只可使用小寫英文字母、數字及連字號"),
    subtitle: z.string().trim().max(200).nullable().optional(),
    summary: z.string().trim().min(10, "請輸入活動簡介").max(400),
    description: z.string().trim().min(20, "請輸入活動詳情").max(8000),
    category: z.string().trim().min(1).max(60),
    location: z.string().trim().min(2).max(180),
    address: z.string().trim().max(300).nullable().optional(),
    start_at: z.iso.datetime(),
    end_at: z.iso.datetime(),
    registration_start_at: z.iso.datetime(),
    registration_deadline: z.iso.datetime(),
    flexible_deadline_enabled: z.boolean().default(false),
    flexible_default_deadline: z.iso.datetime().nullable().optional(),
    capacity: z.coerce.number().int().min(1).max(100000),
    status: z.enum(["draft", "published", "cancelled"]),
    registration_methods: z.array(z.enum(["online", "in_person"])).min(1),
    hero_image_url: z.string().trim().min(1).max(1000),
    poster_image_url: z.string().trim().min(1).max(1000),
    contact_name: z.string().trim().max(100).nullable().optional(),
    contact_phone: z.string().trim().max(50).nullable().optional(),
    contact_address: z.string().trim().max(300).nullable().optional(),
    is_featured: z.boolean().default(false),
    accepts_waitlist: z.boolean().default(false),
    registration_visibility: z.enum(["public", "private"]).default("public"),
    invite_code: z.string().trim().min(4, "邀請碼最少需要 4 個字元").max(40, "邀請碼不可超過 40 個字元").nullable().optional(),
    external_registration: z.boolean().default(false),
    external_registration_url: optionalUrlSchema,
    external_registration_organization: optionalTrimmedString(160),
    email_required: z.boolean().default(false),
    notes_required: z.boolean().default(false),
    custom_registration_fields: z.array(customRegistrationFieldSchema).max(30, "每個活動最多可建立 30 個自訂欄目").default([]),
    event_mode: z.enum(["single", "multi_session", "sub_activity", "external"]).default("single"),
    is_multi_session: z.boolean().default(false),
    sub_activity_mode: z.boolean().default(false),
    max_sub_activity_selections: z.coerce.number().int().min(1).max(50).default(1),
    sub_activity_definitions: z.array(z.object({ id: z.string().trim().min(1).max(120), name: z.string().trim().min(1).max(160) })).max(50).default([]),
    sub_activities: z.array(subActivitySchema).max(50).default([]),
    sessions: z.array(eventSessionSchema).optional().default([]),
  })
  .refine((data) => new Date(data.end_at) > new Date(data.start_at), {
    message: "活動結束時間必須遲於開始時間",
    path: ["end_at"],
  })
  .refine((data) => new Date(data.registration_start_at) <= new Date(data.registration_deadline), {
    message: "開始報名時間必須早於或等於截止報名時間",
    path: ["registration_start_at"],
  })
  .refine((data) => data.event_mode !== "sub_activity" || data.sub_activities.length > 0, {
    message: "子活動模式最少需要建立一個子活動",
    path: ["sub_activities"],
  })
  .refine((data) => data.event_mode !== "sub_activity" || new Set(data.sub_activities.map((item) => item.id)).size === data.sub_activities.length, {
    message: "子活動識別資料重複，請重新整理頁面後再試",
    path: ["sub_activities"],
  })
  .refine((data) => data.event_mode !== "sub_activity" || new Set(data.sub_activities.map((item) => item.name.toLowerCase())).size === data.sub_activities.length, {
    message: "子活動名稱不可重複",
    path: ["sub_activities"],
  })
  .refine((data) => data.event_mode !== "multi_session" || data.sessions.length > 0, {
    message: "多時段活動最少需要一個日期及時段",
    path: ["sessions"],
  })
  .refine((data) => data.event_mode !== "single" || new Date(data.registration_deadline) <= new Date(data.start_at), {
    message: "截止報名時間必須早於或等於活動開始時間",
    path: ["registration_deadline"],
  })
  .refine((data) => data.event_mode !== "multi_session" || (data.flexible_deadline_enabled ? data.sessions.every((session) => Boolean(session.registration_cutoff_at) && new Date(session.registration_cutoff_at!) <= new Date(session.start_at)) : data.sessions.every((session) => new Date(data.registration_deadline) <= new Date(session.start_at))), {
    message: "截止報名時間必須早於所有活動時段",
    path: ["registration_deadline"],
  })
  .refine((data) => data.event_mode !== "sub_activity" || data.status === "draft" || data.sub_activities.some((item) => item.sessions.length > 0), {
    message: "公開子活動模式最少需要一個可報名時段",
    path: ["sub_activities"],
  })
  .refine((data) => data.event_mode !== "sub_activity" || (data.flexible_deadline_enabled ? data.sub_activities.flatMap((item) => item.sessions).every((session) => Boolean(session.registration_cutoff_at) && new Date(session.registration_cutoff_at!) <= new Date(session.start_at)) : data.sub_activities.flatMap((item) => item.sessions).every((session) => new Date(data.registration_deadline) <= new Date(session.start_at))), {
    message: "截止報名時間必須早於所有子活動時段",
    path: ["registration_deadline"],
  })
  .superRefine((data, context) => {
    if (!data.external_registration) return;
    if (!data.external_registration_url) context.addIssue({ code: "custom", path: ["external_registration_url"], message: "外部連結報名活動必須輸入報名網址" });
    if (!data.external_registration_organization) context.addIssue({ code: "custom", path: ["external_registration_organization"], message: "外部連結報名活動必須輸入負責機構" });
  });

export const checkInSchema = z.object({
  token: z.uuid("QR Code 憑證無效"),
});


export const siteSettingsSchema = z.object({
  hero_title: z.string().trim().min(2, "請輸入首頁主標題").max(240, "首頁主標題不可超過 240 字"),
  hero_description: z.string().trim().min(2, "請輸入首頁說明文字").max(800, "首頁說明文字不可超過 800 字"),
  hero_image_url: z.string().trim().min(1, "請上載或輸入橫額圖片").max(1000),
  hero_image_alt: z.string().trim().min(1, "請輸入圖片替代文字").max(240),
  hero_button_enabled: z.boolean().default(false),
  hero_button_label: z.string().trim().max(80, "快捷按鈕文字不可超過 80 字").default("立即報名"),
  hero_button_position: z.enum(["left", "center", "right"]).default("center"),
  hero_button_link_type: z.enum(["event", "external"]).default("event"),
  hero_button_event_slug: optionalTrimmedString(120),
  hero_button_external_url: optionalUrlSchema,
}).superRefine((data, context) => {
  if (!data.hero_button_enabled) return;

  if (data.hero_button_label.trim().length < 1) {
    context.addIssue({ code: "custom", path: ["hero_button_label"], message: "請輸入快捷按鈕文字" });
  }

  if (data.hero_button_link_type === "event" && !data.hero_button_event_slug) {
    context.addIssue({ code: "custom", path: ["hero_button_event_slug"], message: "請選擇要連結的活動" });
  }

  if (data.hero_button_link_type === "external" && !data.hero_button_external_url) {
    context.addIssue({ code: "custom", path: ["hero_button_external_url"], message: "請輸入外部連結網址" });
  }
});

const adminRegistrationFields = {
  fullName: z.string().trim().min(2, "請輸入姓名").max(80),
  email: optionalEmailSchema,
  phone: z.string().trim().min(8, "請輸入聯絡電話").max(30),
  method: z.enum(["online", "in_person"]),
  status: z.enum(["confirmed", "cancelled", "waitlist"]),
  notes: z.string().trim().max(500).optional().default(""),
  attended: z.boolean().optional().default(false),
  sessionId: z.uuid("請選擇有效活動時段").nullable().optional(),
  sessionIds: z.array(z.uuid("請選擇有效活動時段")).max(50).optional().default([]),
};

export const adminRegistrationCreateSchema = z
  .object({
    ...adminRegistrationFields,
    sendEmail: z.boolean().optional().default(false),
  })
  .refine((data) => data.status === "confirmed" || !data.attended, {
    message: "只有已確認參加者可以設定為已出席",
    path: ["attended"],
  })
  .refine((data) => !data.sendEmail || Boolean(data.email), {
    message: "如要發送確認電郵，請先輸入電郵地址",
    path: ["sendEmail"],
  });

export const adminRegistrationUpdateSchema = z
  .object(adminRegistrationFields)
  .refine((data) => data.status === "confirmed" || !data.attended, {
    message: "只有已確認參加者可以設定為已出席",
    path: ["attended"],
  });


export const telegramSettingsSchema = z.object({
  enabled: z.boolean(),
  frequency: z.enum(["instant", "3h", "12h", "daily"]),
  chatId: z.string().trim().max(80).optional().default(""),
});

export const emailNotificationSettingsSchema = z.object({
  enabled: z.boolean(),
  template_key: z.enum(["standard", "friendly", "concise", "custom"]),
  subject_template: z.string().trim().min(2, "請輸入電郵主旨").max(300),
  body_template: z.string().trim().min(10, "請輸入電郵內容").max(6000),
  include_qr: z.boolean(),
  reply_to: optionalEmailSchema,
});
