export async function onRequestPost(context) {
  try {
    const { email, clubId, clubName } = await context.request.json();

    if (!email) {
      return new Response(JSON.stringify({ error: "Email is required" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const response = await fetch(context.env.GMAIL_SCRIPT_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        to: email,
        subject: `Subscribed to ${clubName || "DHS Club"} Updates!`,
        html: `<p>Hi!</p><p>You are now subscribed to updates for <strong>${clubName || clubId}</strong> on the Dulles High School Clubs & Organizations directory.</p>`,
      }),
    });

    if (!response.ok) {
      throw new Error("Failed to trigger Gmail script");
    }

    return new Response(JSON.stringify({ success: true, message: "Confirmation email sent!" }), {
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