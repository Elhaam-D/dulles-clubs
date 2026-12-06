export async function onRequestPost(context) {
    try {
      const { clubId, email } = await context.request.json();
      
      // In production with Cloudflare KV, store the email:
      // await context.env.NOTIFICATIONS_KV.put(`${clubId}:${email}`, new Date().toISOString());
  
      return new Response(JSON.stringify({ success: true, message: `Subscribed ${email} to ${clubId}` }), {
        headers: { "Content-Type": "application/json" }
      });
    } catch (err) {
      return new Response(JSON.stringify({ success: false, error: err.message }), { status: 400 });
    }
  }