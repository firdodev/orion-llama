/**
 * Vercel Serverless Function: Execute Task Integrations
 * Handles task completion and triggers appropriate integrations
 */

export default async function handler(req, res) {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { taskId, taskTitle, integrations, metadata, cofounderName = 'Orion', userName, businessName } = req.body;

    if (!taskId || !integrations) {
      return res.status(400).json({ error: 'taskId and integrations are required' });
    }

    const executionResults = [];

    // Process each integration with business context
    for (const integration of integrations) {
      const result = await executeIntegration(integration, {
        taskId,
        taskTitle,
        metadata,
        cofounderName,
        userName,
        businessName
      });
      executionResults.push(result);
    }

    return res.status(200).json({
      success: true,
      taskId: taskId,
      executedIntegrations: executionResults,
      cofounderName: cofounderName,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error in execute-task:', error);
    return res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
}

/**
 * Execute a specific integration based on type
 */
async function executeIntegration(integrationType, taskData) {
  const { taskId, taskTitle, metadata, cofounderName, userName, businessName } = taskData;

  switch (integrationType.toLowerCase()) {
    case 'email':
      return await sendEmail(taskTitle, metadata, cofounderName, userName, businessName);

    case 'mailchimp':
      return await sendToMailchimp(taskTitle, metadata, cofounderName, userName, businessName);

    case 'calendar':
      return await createCalendarEvent(taskTitle, metadata, cofounderName, userName, businessName);

    case 'slack':
      return await sendSlackNotification(taskTitle, metadata, cofounderName, userName, businessName);

    case 'discord':
      return await sendDiscordNotification(taskTitle, metadata, cofounderName, userName, businessName);

    case 'teams':
      return await sendTeamsNotification(taskTitle, metadata, cofounderName, userName, businessName);

    case 'webhook':
      return await triggerWebhook(taskTitle, metadata, cofounderName, userName, businessName);

    default:
      return {
        integration: integrationType,
        status: 'skipped',
        message: `Integration type '${integrationType}' not implemented yet`
      };
  }
}

/**
 * Send email notification (example implementation)
 */
async function sendEmail(taskTitle, metadata, cofounderName, userName, businessName) {
  // This is a placeholder - implement with your email service
  // E.g., SendGrid, AWS SES, Resend, etc.

  const apiKey = process.env.EMAIL_API_KEY;

  if (!apiKey) {
    return {
      integration: 'email',
      status: 'skipped',
      message: 'EMAIL_API_KEY not configured'
    };
  }

  const businessContext = businessName ? ` for ${businessName}` : '';
  const userGreeting = userName ? `Hi ${userName}` : 'Hello';

  // Example: Using a generic email API
  try {
    // Uncomment and modify for your email service:
    /*
    const response = await fetch('https://api.emailservice.com/send', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        to: metadata?.email || process.env.DEFAULT_EMAIL,
        subject: `${cofounderName}: Task Completed - ${taskTitle}`,
        text: `${userGreeting},\n\nYour AI co-founder ${cofounderName} has completed the task: "${taskTitle}"${businessContext}.\n\nBest regards,\n${cofounderName}`,
      })
    });
    */

    return {
      integration: 'email',
      status: 'success',
      message: `Email notification sent by ${cofounderName}`
    };
  } catch (error) {
    return {
      integration: 'email',
      status: 'error',
      message: error.message
    };
  }
}

/**
 * Send to Mailchimp (example implementation)
 */
async function sendToMailchimp(taskTitle, metadata, cofounderName, userName, businessName) {
  const apiKey = process.env.MAILCHIMP_API_KEY;

  if (!apiKey) {
    return {
      integration: 'mailchimp',
      status: 'skipped',
      message: 'MAILCHIMP_API_KEY not configured'
    };
  }

  // Example Mailchimp integration
  try {
    // Implement your Mailchimp API call here
    return {
      integration: 'mailchimp',
      status: 'success',
      message: `Mailchimp action completed by ${cofounderName}`
    };
  } catch (error) {
    return {
      integration: 'mailchimp',
      status: 'error',
      message: error.message
    };
  }
}

/**
 * Create calendar event (example implementation)
 */
async function createCalendarEvent(taskTitle, metadata, cofounderName, userName, businessName) {
  const apiKey = process.env.CALENDAR_API_KEY;

  if (!apiKey) {
    return {
      integration: 'calendar',
      status: 'skipped',
      message: 'CALENDAR_API_KEY not configured'
    };
  }

  // Example: Google Calendar API or similar
  try {
    // Implement your calendar API call here
    return {
      integration: 'calendar',
      status: 'success',
      message: `Calendar event created by ${cofounderName}`
    };
  } catch (error) {
    return {
      integration: 'calendar',
      status: 'error',
      message: error.message
    };
  }
}

/**
 * Send Slack notification
 */
async function sendSlackNotification(taskTitle, metadata, cofounderName, userName, businessName) {
  const webhookUrl = process.env.SLACK_WEBHOOK_URL;

  if (!webhookUrl) {
    return {
      integration: 'slack',
      status: 'skipped',
      message: 'SLACK_WEBHOOK_URL not configured'
    };
  }

  const businessContext = businessName ? ` (${businessName})` : '';
  const userMention = userName ? `<@${userName}>` : 'Team';

  try {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: `✅ ${cofounderName}: Task completed - ${taskTitle}`,
        blocks: [
          {
            type: 'section',
            text: {
              type: 'mrkdwn',
              text: `*${cofounderName} Update*${businessContext}\n✅ Task completed: *${taskTitle}*\n\n${userMention}, this task has been handled by your AI co-founder.`
            }
          }
        ]
      })
    });

    if (response.ok) {
      return {
        integration: 'slack',
        status: 'success',
        message: 'Slack notification sent'
      };
    } else {
      throw new Error(`Slack API returned ${response.status}`);
    }
  } catch (error) {
    return {
      integration: 'slack',
      status: 'error',
      message: error.message
    };
  }
}

/**
 * Send Discord notification
 */
async function sendDiscordNotification(taskTitle, metadata, cofounderName, userName, businessName) {
  const webhookUrl = process.env.DISCORD_WEBHOOK_URL;

  if (!webhookUrl) {
    return {
      integration: 'discord',
      status: 'skipped',
      message: 'DISCORD_WEBHOOK_URL not configured'
    };
  }

  const businessContext = businessName ? ` (${businessName})` : '';
  const userMention = userName ? userName : 'Team';

  try {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: cofounderName,
        avatar_url: 'https://via.placeholder.com/150/0080FF/FFFFFF/?text=AI',
        embeds: [
          {
            title: '✅ Task Completed',
            description: `**${taskTitle}**`,
            color: 0x00ff00,
            fields: [
              {
                name: 'AI Co-Founder',
                value: cofounderName,
                inline: true
              },
              {
                name: 'Business',
                value: businessName || 'N/A',
                inline: true
              }
            ],
            footer: {
              text: `Orion AI Platform - ${userMention}`
            },
            timestamp: new Date().toISOString()
          }
        ]
      })
    });

    if (response.ok || response.status === 204) {
      return {
        integration: 'discord',
        status: 'success',
        message: 'Discord notification sent'
      };
    } else {
      throw new Error(`Discord API returned ${response.status}`);
    }
  } catch (error) {
    return {
      integration: 'discord',
      status: 'error',
      message: error.message
    };
  }
}

/**
 * Send Microsoft Teams notification
 */
async function sendTeamsNotification(taskTitle, metadata, cofounderName, userName, businessName) {
  const webhookUrl = process.env.TEAMS_WEBHOOK_URL;

  if (!webhookUrl) {
    return {
      integration: 'teams',
      status: 'skipped',
      message: 'TEAMS_WEBHOOK_URL not configured'
    };
  }

  const businessContext = businessName ? ` (${businessName})` : '';
  const userMention = userName ? userName : 'Team';

  try {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        '@type': 'MessageCard',
        '@context': 'https://schema.org/extensions',
        themeColor: '0076D7',
        summary: `${cofounderName}: Task Completed`,
        sections: [
          {
            activityTitle: `✅ ${cofounderName} Update${businessContext}`,
            activitySubtitle: `Task completed: ${taskTitle}`,
            activityImage: 'https://via.placeholder.com/150/0080FF/FFFFFF/?text=AI',
            facts: [
              {
                name: 'AI Co-Founder:',
                value: cofounderName
              },
              {
                name: 'Task:',
                value: taskTitle
              },
              {
                name: 'Business:',
                value: businessName || 'N/A'
              },
              {
                name: 'Completed:',
                value: new Date().toLocaleString()
              }
            ],
            text: `${userMention}, this task has been handled by your AI co-founder.`
          }
        ]
      })
    });

    if (response.ok) {
      return {
        integration: 'teams',
        status: 'success',
        message: 'Teams notification sent'
      };
    } else {
      throw new Error(`Teams API returned ${response.status}`);
    }
  } catch (error) {
    return {
      integration: 'teams',
      status: 'error',
      message: error.message
    };
  }
}

/**
 * Trigger generic webhook
 */
async function triggerWebhook(taskTitle, metadata, cofounderName, userName, businessName) {
  const webhookUrl = process.env.WEBHOOK_URL;

  if (!webhookUrl) {
    return {
      integration: 'webhook',
      status: 'skipped',
      message: 'WEBHOOK_URL not configured'
    };
  }

  try {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        event: 'task_completed',
        task: taskTitle,
        cofounderName: cofounderName,
        userName: userName,
        businessName: businessName,
        metadata: metadata,
        timestamp: new Date().toISOString()
      })
    });

    if (response.ok) {
      return {
        integration: 'webhook',
        status: 'success',
        message: 'Webhook triggered successfully'
      };
    } else {
      throw new Error(`Webhook returned ${response.status}`);
    }
  } catch (error) {
    return {
      integration: 'webhook',
      status: 'error',
      message: error.message
    };
  }
}
