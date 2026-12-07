export async function onRequestPost(context) {
  try {
    const body = await context.request.json();
    const { type, email, clubId, clubName, changes } = body;
    const displayClub = clubName || clubId || "Dulles High School Club";

    if (!clubId) {
      return new Response(JSON.stringify({ error: "Club ID is required." }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    // 1. Admin clicks "Save & Notify Subscribers" -> Query D1 for all subscribers of this club
    if (type === "update") {
      const { results } = await context.env.DB.prepare(
        "SELECT email FROM subscribers WHERE club_id = ?"
      )
        .bind(clubId)
        .all();

      const recipientList = (results || []).map((row) => row.email);

      if (recipientList.length === 0) {
        return new Response(
          JSON.stringify({
            success: true,
            count: 0,
            message: "Club details saved. There are currently no subscribers registered for this club yet.",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }

      const changeDetails = changes
        ? `<p><strong>Summary of Updates:</strong></p>${changes}`
        : `<p>Please visit the Dulles High School Clubs &amp; Organizations directory to view the latest details.</p>`;

      for (const recipient of recipientList) {
        const res = await fetch(context.env.GMAIL_SCRIPT_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            to: recipient,
            subject: `Dulles High School Clubs & Organizations: Update for ${displayClub}`,
            html: `
              <p>Hello,</p>
              <p>An update has been posted for <strong>${displayClub}</strong> on the Dulles High School Clubs &amp; Organizations directory.</p>
              ${changeDetails}
              <p>View full club details at <a href="https://dhs-clubs-orgs.pages.dev">dhs-clubs-orgs.pages.dev</a>.</p>
              <p>Sincerely,<br>Dulles High School Clubs &amp; Organizations</p>
            `,
          }),
        });

        if (res.status >= 400) {
          throw new Error(`Gmail script returned status ${res.status}`);
        }
      }

      return new Response(
        JSON.stringify({
          success: true,
          count: recipientList.length,
          message: `Club details updated and notification emails sent to ${recipientList.length} subscriber(s)!`,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }

    // 2. Student clicks "Notify Me" -> Save to D1 and send confirmation email
    if (!email) {
      return new Response(JSON.stringify({ error: "Email address is required." }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    await context.env.DB.prepare(
      "INSERT OR IGNORE INTO subscribers (club_id, email) VALUES (?, ?)"
    )
      .bind(clubId, email.trim().toLowerCase())
      .run();

    const res = await fetch(context.env.GMAIL_SCRIPT_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        to: email,
        subject: `Subscription Confirmation: ${displayClub}`,
        html: `
          <p>Hello,</p>
          <p>This email confirms that you have subscribed to notifications for <strong>${displayClub}</strong> through the Dulles High School Clubs &amp; Organizations directory.</p>
          <p>You will receive an email whenever updates are posted for this organization.</p>
          <p>Sincerely,<br>Dulles High School Clubs &amp; Organizations</p>
        `,
      }),
    });

    if (res.status >= 400) {
      throw new Error(`Gmail script returned status ${res.status}`);
    }

    return new Response(
      JSON.stringify({ success: true, message: "Confirmation email sent." }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}