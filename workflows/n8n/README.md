Workflows

This folder contains starter n8n workflow exports (JSON) to wire Aegis automations.

- Food Photo to Macros: trigger on storage upload (S3/GCS/Supabase) → HTTP Request to API /api/food/suggest → push suggestion via Expo/FCM.
- Protein Reminder: daily cron at 15:00 → HTTP Request to API /api/daily-totals → if protein < goal × threshold, send notification.
- Weekly Summary: Sunday cron → request metrics and compile email/push.

Import the JSON files in n8n Cloud or self-hosted and set credentials/secrets.

