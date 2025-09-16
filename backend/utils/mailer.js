const nodemailer = require('nodemailer');

// Create transporter for email sending
const createTransporter = () => {
  return nodemailer.createTransporter({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASSWORD
    }
  });
};

// Send vaccination reminder email
const sendVaccinationReminder = async (userEmail, childName, vaccineName, scheduledDate, daysUntilDue) => {
  try {
    const transporter = createTransporter();
    
    const formattedDate = new Date(scheduledDate).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    const subject = daysUntilDue <= 0 
      ? `URGENT: ${childName}'s vaccination is overdue!`
      : `Reminder: ${childName}'s vaccination due in ${daysUntilDue} day${daysUntilDue === 1 ? '' : 's'}`;

    const urgencyText = daysUntilDue <= 0 
      ? 'This vaccination is OVERDUE and should be scheduled immediately.'
      : daysUntilDue <= 3 
        ? 'This vaccination is due soon. Please schedule an appointment.'
        : 'This is a friendly reminder about an upcoming vaccination.';

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Vaccination Reminder</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #2563eb; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
          .content { background: #f8fafc; padding: 20px; border-radius: 0 0 8px 8px; }
          .vaccine-info { background: white; padding: 20px; margin: 20px 0; border-radius: 8px; border-left: 4px solid #2563eb; }
          .urgent { border-left-color: #ef4444; background: #fef2f2; }
          .button { display: inline-block; background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 10px 0; }
          .footer { text-align: center; margin-top: 20px; color: #64748b; font-size: 14px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🛡️ VaxCare Vaccination Reminder</h1>
          </div>
          <div class="content">
            <h2>Hello!</h2>
            <p>This is a reminder about <strong>${childName}</strong>'s vaccination schedule.</p>
            
            <div class="vaccine-info ${daysUntilDue <= 0 ? 'urgent' : ''}">
              <h3>${vaccineName}</h3>
              <p><strong>Scheduled Date:</strong> ${formattedDate}</p>
              <p><strong>Status:</strong> ${daysUntilDue <= 0 ? 'OVERDUE' : 'Upcoming'}</p>
              <p><strong>${urgencyText}</strong></p>
            </div>
            
            <p>Please contact your healthcare provider to schedule this vaccination.</p>
            
            <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/schedule.html" class="button">
              View Full Schedule
            </a>
            
            <div class="footer">
              <p>This is an automated reminder from VaxCare.</p>
              <p>To unsubscribe from reminders, please contact support.</p>
            </div>
          </div>
        </div>
      </body>
      </html>
    `;

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: userEmail,
      subject: subject,
      html: htmlContent
    };

    await transporter.sendMail(mailOptions);
    console.log(`Vaccination reminder sent to ${userEmail} for ${childName}`);
    return true;
  } catch (error) {
    console.error('Error sending email reminder:', error);
    return false;
  }
};

// Send weekly summary email
const sendWeeklySummary = async (userEmail, childName, upcomingVaccines, overdueVaccines) => {
  try {
    const transporter = createTransporter();
    
    const hasOverdue = overdueVaccines.length > 0;
    const hasUpcoming = upcomingVaccines.length > 0;
    
    const subject = hasOverdue 
      ? `URGENT: ${childName} has overdue vaccinations`
      : hasUpcoming 
        ? `Weekly Summary: ${childName}'s vaccination schedule`
        : `Great job! ${childName} is up to date with vaccinations`;

    let vaccinesList = '';
    
    if (hasOverdue) {
      vaccinesList += '<h3>⚠️ Overdue Vaccinations:</h3><ul>';
      overdueVaccines.forEach(vaccine => {
        const date = new Date(vaccine.scheduled_date).toLocaleDateString();
        vaccinesList += `<li><strong>${vaccine.vaccine_name}</strong> - Due: ${date}</li>`;
      });
      vaccinesList += '</ul>';
    }
    
    if (hasUpcoming) {
      vaccinesList += '<h3>📅 Upcoming Vaccinations:</h3><ul>';
      upcomingVaccines.forEach(vaccine => {
        const date = new Date(vaccine.scheduled_date).toLocaleDateString();
        vaccinesList += `<li><strong>${vaccine.vaccine_name}</strong> - Due: ${date}</li>`;
      });
      vaccinesList += '</ul>';
    }

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Weekly Vaccination Summary</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #2563eb; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
          .content { background: #f8fafc; padding: 20px; border-radius: 0 0 8px 8px; }
          .summary { background: white; padding: 20px; margin: 20px 0; border-radius: 8px; }
          .urgent { border-left: 4px solid #ef4444; }
          .upcoming { border-left: 4px solid #f59e0b; }
          .button { display: inline-block; background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 10px 0; }
          .footer { text-align: center; margin-top: 20px; color: #64748b; font-size: 14px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🛡️ VaxCare Weekly Summary</h1>
          </div>
          <div class="content">
            <h2>Hello!</h2>
            <p>Here's your weekly vaccination summary for <strong>${childName}</strong>.</p>
            
            <div class="summary ${hasOverdue ? 'urgent' : hasUpcoming ? 'upcoming' : ''}">
              ${vaccinesList}
              
              ${!hasOverdue && !hasUpcoming ? '<p>🎉 Great job! All vaccinations are up to date.</p>' : ''}
            </div>
            
            <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/schedule.html" class="button">
              View Full Schedule
            </a>
            
            <div class="footer">
              <p>This is an automated weekly summary from VaxCare.</p>
              <p>To unsubscribe from reminders, please contact support.</p>
            </div>
          </div>
        </div>
      </body>
      </html>
    `;

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: userEmail,
      subject: subject,
      html: htmlContent
    };

    await transporter.sendMail(mailOptions);
    console.log(`Weekly summary sent to ${userEmail} for ${childName}`);
    return true;
  } catch (error) {
    console.error('Error sending weekly summary:', error);
    return false;
  }
};

module.exports = {
  sendVaccinationReminder,
  sendWeeklySummary
};


