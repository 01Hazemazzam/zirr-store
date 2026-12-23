"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { list, shell } from "@/lib/i18n/admin";
import { buttonVariants } from "@/components/ui/button";
import { Empty, Panel } from "@/components/admin/page";

export default function NotFound() {
  const { locale } = useParams<{ locale: string }>();
  const l = isLocale(locale) ? locale : "ar";
  return <Panel flush><Empty text={list[l].notFound}><Link href={`/${l}/admin`} className={buttonVariants()}>{shell[l].overview}</Link></Empty></Panel>;
}
