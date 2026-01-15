import { getTenantPrisma } from "../prisma-client/tenant-client";
import dayjs from "dayjs";
import { io } from "../utils/socket"; // Reference to your Socket.IO server

export async function processDueFollowUps(dbUrl: string) {
  const tenantPrisma = getTenantPrisma(dbUrl);
  console.log(`get dburl in followup: ${dbUrl}`);

  const dueFollowUps = await tenantPrisma.followUp.findMany({
    where: {
      doneAt: null,
      followUpStatus: {
        in: ["PENDING", "MISSED"],
      },
    },
    include: {
      enquiry: true,
    },
  });

  console.log("get DueFoolowUp", dueFollowUps);

  for (const followUp of dueFollowUps) {
    try {
      const notificationMessage = `${followUp.remark} follow-up due for ${followUp.enquiry.name} (${followUp.enquiry.contact})`;

      console.log("notificationMessage", notificationMessage);

      io.to(followUp.enquiry.clientAdminId).emit("followup-notification", {
        notificationMessage,
        createdAt: new Date().toISOString(),
      });

      const existingNotification = await tenantPrisma.notification.findUnique({
        where: { followUpId: followUp.id },
      });

      if (existingNotification) {
        console.log(
          `⚠️ Notification already exists for follow-up ${followUp.id}`
        );
        console.log("🧪 Youll ALWAYS see this log"); // this line never runs
        continue;
        console.log("🧪 Youll NEVER see this log"); // this line never runs
      }

      const message = `${followUp.remark} follow-up due for ${followUp.enquiry.name} (${followUp.enquiry.contact})`;

      const notification = await tenantPrisma.notification.create({
        data: {
          message,
          clientAdminId: followUp.enquiry.clientAdminId,
          followUpId: followUp.id,
        },
      });

      console.log("Notification Created", notification);

      io.to(followUp.enquiry.clientAdminId).emit("new-followup-notification", {
        message,
        createdAt: new Date().toISOString(),
      });

      if (dayjs(followUp.scheduledAt).isBefore(dayjs().subtract(1, "day"))) {
        await tenantPrisma.followUp.update({
          where: { id: followUp.id },
          data: {
            followUpStatus: "MISSED",
          },
        });
        console.log(
          `❌ Marked follow-up as MISSED for ${followUp.enquiry.name}`
        );
      }
    } catch (err) {
      console.error(`Error processing follow-up ${followUp.id}:`, err);
    }
  }

  // for (const followUp of dueFollowUps) {
  //   // Send email/notification here...
  //   // console.log(`🔔 Reminder: Follow-up due for ${followUp.enquiry.name} (${followUp.enquiry.contact})`);
  //   // const message = `Follow-up due for ${followUp.enquiry.name} (${followUp.enquiry.contact})`;

  //   // await tenantPrisma.notification.create({
  //   //   data: {
  //   //     message,
  //   //     clientAdminId: followUp.enquiry.clientAdminId,
  //   //   },
  //   // });

  //   // Skip if already has notification
  //   const existingNotification = await tenantPrisma.notification.findUnique({
  //     where: { followUpId: followUp.id } as any,
  //   });

  //   if (existingNotification) {
  //     console.log(`⚠️ Notification already exists for follow-up ${followUp.id}`);
  //     continue;
  //   }

  //   const message = `Follow-up due for ${followUp.enquiry.name} (${followUp.enquiry.contact})`;

  //   const notification = await tenantPrisma.notification.create({
  //     data: {
  //       message,
  //       clientAdminId: followUp.enquiry.clientAdminId,
  //       followUpId: followUp.id,
  //     } as any
  //   });

  //   console.log("Notification Created", notification);

  //   // Emit real-time notification to frontend via socket.io
  //   io.to(followUp.enquiry.clientAdminId).emit('new-followup-notification', { message });

  //   // Optional: Mark as MISSED if overdue by > 1 day
  //   if (dayjs(followUp.scheduledAt).isBefore(dayjs().subtract(1, 'day'))) {
  //     await tenantPrisma.followUp.update({
  //       where: { id: followUp.id },
  //       data: {
  //         followUpStatus: 'MISSED',
  //       },
  //     });
  //     console.log(`❌ Marked follow-up as MISSED for ${followUp.enquiry.name}`);
  //   }
  // }
}
