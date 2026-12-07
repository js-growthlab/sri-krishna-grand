Sri Krishna Grand Admin - password recovery update

1. Extract this ZIP.
2. Copy/replace the files in your existing admin project folder:
   index.html
   css/style.css
   js/config.js
   js/app.js
3. Keep a backup of the old folder first.
4. Open the updated index.html in Dreamweaver Preview.
5. In Supabase Authentication > URL Configuration, keep your Site URL and Redirect URL matching the current Dreamweaver preview address.
6. On login page, enter your admin email and click Forgot password? to request a fresh email.
7. Open the newest email. It should return to this admin page and show the Create new password form.

Never put a Supabase secret/service-role key in these files. Only the publishable key belongs in js/config.js.
Dreamweaver preview ports can change. If the preview address changes, update Supabase Redirect URLs to match it before requesting another recovery email.
