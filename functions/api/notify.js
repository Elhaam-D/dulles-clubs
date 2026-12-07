export async function onRequestPost(context) {
  try {
    const body = await context.request.json();
    const { type, email, emails, clubId, clubName, changes } = body;
    const displayClub = clubName || clubId || "Dulles High School Club";

    // Case 1: Club Officer/Sponsor clicks "Save Changes and Notify Subscribers"
    if (type === "update" || Array.isArray(emails)) {
      const recipientList = Array.isArray(emails) ? emails : [];

      if (recipientList.length === 0) {
        return new Response(
          JSON.stringify({ success: true, message: "No subscribers to notify." }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }

      const changeDetails = changes
        ? `<p><strong>Summary of Updates:</strong></p><p>${changes}</p>`
        : `<p>Please visit the Dulles High School Clubs &amp; Organizations directory to view the latest meeting details and announcements.</p>`;

      for (const recipient of recipientList) {
        await fetch(context.env.GMAIL_SCRIPT_URL, {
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
      }

      return new Response(
        JSON.stringify({ success: true, message: `Notified ${recipientList.length} subscriber(s).` }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }

    // Case 2: Student subscribes via "Notify Me"
    if (!email) {
      return new Response(JSON.stringify({ error: "Email address is required." }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const response = await fetch(context.env.GMAIL_SCRIPT_URL, {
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

    if (!response.ok) {
      throw new Error("Failed to send email via Gmail service.");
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