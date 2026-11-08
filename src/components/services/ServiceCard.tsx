"use client";

import * as React from "react";
import { Trash2, Recycle, Trees, Scissors, Dog, Truck, Phone, Copy, Check } from "lucide-react";
import { CommunityService } from "@/types";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

interface ServiceCardProps {
  service: CommunityService;
}

export function ServiceCard({ service }: ServiceCardProps) {
  const [copied, setCopied] = React.useState(false);

  const getIcon = (iconName: string) => {
    switch (iconName) {
      case "Trash2":
        return <Trash2 className="w-5 h-5 text-emerald-700" />;
      case "Recycle":
        return <Recycle className="w-5 h-5 text-sky-700" />;
      case "Trees":
        return <Trees className="w-5 h-5 text-amber-700" />;
      case "Scissors":
        return <Scissors className="w-5 h-5 text-green-700" />;
      case "Dog":
        return <Dog className="w-5 h-5 text-indigo-700" />;
      case "Truck":
        return <Truck className="w-5 h-5 text-orange-700" />;
      default:
        return <Trash2 className="w-5 h-5 text-slate-700" />;
    }
  };

  const handleCopyPhone = () => {
    if (service.contactPhone) {
      navigator.clipboard.writeText(service.contactPhone);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <Card className="p-6 flex flex-col justify-between hover:border-slate-300 transition-all">
      <div>
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="p-3 rounded-xl bg-slate-100 shrink-0">
            {getIcon(service.iconName)}
          </div>
          <Badge variant="success">{service.provider}</Badge>
        </div>

        <h4 className="text-lg font-bold text-slate-900 mb-1">{service.title}</h4>
        <div className="text-xs font-semibold text-emerald-700 uppercase tracking-wide mb-3">
          Schedule: {service.schedule}
        </div>

        <p className="text-sm text-slate-600 leading-relaxed mb-4">
          {service.description}
        </p>

        {service.notes && (
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-100 text-xs text-slate-500 leading-relaxed">
            <strong className="text-slate-700">Resident Notice:</strong> {service.notes}
          </div>
        )}
      </div>

      {/* Contact Info Footer */}
      {service.contactPhone && (
        <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <Phone className="w-3.5 h-3.5 text-slate-400" />
            <a href={`tel:${service.contactPhone}`} className="hover:text-emerald-700 font-medium">
              {service.contactPhone}
            </a>
          </div>
          <button
            onClick={handleCopyPhone}
            className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-emerald-700 px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
            title="Copy phone number"
          >
            {copied ? (
              <>
                <Check className="w-3 h-3 text-emerald-600" />
                <span className="text-emerald-600 font-medium">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3 h-3" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      )}
    </Card>
  );
}

