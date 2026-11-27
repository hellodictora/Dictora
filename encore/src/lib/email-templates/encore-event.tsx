import React from "react";
import {
  Html,
  Head,
  Preview,
  Body,
  Container,
  Heading,
  Text,
  Button,
  Section,
  Hr,
} from "@react-email/components";
import { render } from "@react-email/render";
import { safeNotificationHref } from "../app/phase-four";
// Preparation only: no sender domain, registry or send helper is configured yet.
export const emailEvents = {
  request: "Booking request",
  quote: "Quote ready",
  acceptance: "Booking accepted",
  attorney_ready: "Contract ready for attorney review",
  sign_ready: "Contract ready to sign",
  signed: "Contract signed",
  deposit: "Deposit received",
  balance: "Balance payment",
  receipt: "Payment receipt",
  payout: "Artist payout",
  message_digest: "New event messages",
  review: "New event review",
  dispute: "Dispute update",
  founding_received: "Founding Artist application received",
  founding_approved: "Welcome, Founding Artist",
  founding_waitlisted: "Founding Artist waitlist update",
} as const;
export function EncoreEventEmail({
  title,
  body,
  href,
}: {
  title: string;
  body: string;
  href: string;
}) {
  return (
    <Html lang="en">
      <Head />
      <Preview>{title}</Preview>
      <Body
        style={{ backgroundColor: "#ffffff", fontFamily: "Arial,sans-serif", color: "#14202E" }}
      >
        <Container style={{ maxWidth: 560, padding: "36px 24px" }}>
          <Section style={{ borderTop: "4px solid #C8A96A", paddingTop: 24 }}>
            <Text style={{ fontSize: 28, fontFamily: "Georgia,serif", margin: "0 0 8px" }}>
              Encore
            </Text>
            <Text style={{ color: "#6B5426", fontSize: 12 }}>
              the talent that they will ask for again
            </Text>
          </Section>
          <Heading style={{ fontFamily: "Georgia,serif", fontWeight: 400, fontSize: 28 }}>
            {title}
          </Heading>
          <Text style={{ fontSize: 16, lineHeight: "26px" }}>{body}</Text>
          <Button
            href={`https://zipseed-project-maker.lovable.app${safeNotificationHref(href)}`}
            style={{
              backgroundColor: "#14202E",
              color: "#ffffff",
              padding: "14px 24px",
              borderRadius: 4,
            }}
          >
            Open Encore
          </Button>
          <Hr style={{ borderColor: "#C8A96A", marginTop: 32 }} />
          <Text style={{ fontSize: 12 }}>Encore · New Orleans</Text>
        </Container>
      </Body>
    </Html>
  );
}
export const preparedTemplates = Object.fromEntries(
  Object.entries(emailEvents).map(([event, subject]) => [
    event,
    {
      component: EncoreEventEmail,
      subject,
      displayName: subject,
      previewData: {
        title: subject,
        body: "Open Encore to review this event update.",
        href: "/app/notifications",
      },
    },
  ]),
);
export async function renderEventEmail(event: { title: string; body: string; href: string }) {
  return render(<EncoreEventEmail {...event} />);
}
