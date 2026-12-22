"use client";

import { useEffect } from "react";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";

export default function SectionError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <>
      <PageHeader title="This page didn't load">Nothing you saved is lost. The other sections still work.</PageHeader>
      <Button size="lg" onClick={() => retry()}>Try again</Button>
    </>
  );
}
