// functions/api/notify.js

export async function onRequestPost(context) {
  try {
    // Parse the JSON payload sent from your frontend (club-detail.js)
    const { email, clubId } = await context.request.json();

    if (!email) {
      return new Response(JSON.stringify({ error: "Email is required" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    // TODO: Add your database saving or email provider logic here (e.g., Resend)

    return new Response(JSON.stringify({ success: true, message: "Subscribed successfully!" }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });

  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}