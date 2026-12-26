"use client";

import { useEffect } from "react";

export function GoogleTag({ gtagId }: { gtagId: string }) {
  useEffect(() => {
    const script = document.createElement("script");
    script.src = `https://www.googletagmanager.com/gtag/js?id=${gtagId}`;
    script.async = true;
    document.head.appendChild(script);

    const inline = document.createElement("script");
    inline.text = `
      window.dataLayer = window.dataLayer || [];
      function gtag(){dataLayer.push(arguments);}
      gtag('js', new Date());
      gtag('config', '${gtagId}');
    `;
    document.head.appendChild(inline);

    return () => {
      script.remove();
      inline.remove();
    };
  }, [gtagId]);

  return null;
}
