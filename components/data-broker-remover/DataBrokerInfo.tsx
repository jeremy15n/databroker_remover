"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import * as Collapsible from "@radix-ui/react-collapsible";

interface DataBrokerInfoProps {
  brokerNames: string[];
}

export function DataBrokerInfo({ brokerNames }: DataBrokerInfoProps) {
  const [open, setOpen] = useState<number | null>(null);

  const FAQ_ITEMS = [
    {
      title: "How does it work?",
      content: (
        <ol className="ml-5 list-decimal space-y-2">
          <li>Your name, email and address from My info fill in a deletion request for each broker.</li>
          <li>The emails are sent from your own email account, and you are CC&apos;d on every one.</li>
          <li>Replies come straight to your inbox. Update each broker&apos;s status in the tracking table as they arrive.</li>
          <li>
            Brokers have about 45 days to respond, so the app waits that long before letting you send again. Re-send every
            few months: brokers often re-add people.
          </li>
        </ol>
      ),
    },
    {
      title: `Who are the data brokers? (${brokerNames.length})`,
      content: (
        <div className="space-y-3">
          <p>This is the current list of {brokerNames.length} data brokers that will be contacted:</p>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs sm:grid-cols-3 lg:grid-cols-4">
            {brokerNames.map((broker) => (
              <li key={broker} className="flex items-center gap-2 truncate">
                <span className="h-1 w-1 shrink-0 rounded-full bg-slate-600" />
                {broker}
              </li>
            ))}
          </ul>
        </div>
      ),
    },
    {
      title: "What templates are available?",
      content: (
        <div className="space-y-3">
          <p>
            <strong className="text-slate-200">Standard:</strong> A polite removal request citing applicable data privacy laws.
          </p>
          <p>
            <strong className="text-slate-200">GDPR / CCPA:</strong> A stronger request that explicitly cites GDPR Article 17
            (Right to Erasure) and CCPA Section 1798.105 (Right to Delete), and demands a response within 30 days.
          </p>
        </div>
      ),
    },
  ];

  return (
    <div className="panel divide-line">
      {FAQ_ITEMS.map((item, index) => {
        const isOpen = open === index;
        return (
          <Collapsible.Root key={index} open={isOpen} onOpenChange={(o) => setOpen(o ? index : null)}>
            <Collapsible.Trigger className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition-colors hover:bg-white/[0.02]">
              <span className="text-sm font-medium text-slate-100">{item.title}</span>
              <ChevronDown className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
            </Collapsible.Trigger>
            <Collapsible.Content className="px-5 pb-5 text-sm leading-relaxed text-slate-400">{item.content}</Collapsible.Content>
          </Collapsible.Root>
        );
      })}
    </div>
  );
}
