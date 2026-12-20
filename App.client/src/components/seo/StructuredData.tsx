/**
 * Reusable JSON-LD structured data components.
 *
 * These are thin wrappers that render <script type="application/ld+json"> tags.
 * Use them inside pages that need specific Schema.org markup beyond what
 * SeoHelmet already handles.
 */

interface StructuredDataScriptProps {
    data: Record<string, unknown>;
}

function StructuredDataScript({ data }: StructuredDataScriptProps) {
    return (
        <script type="application/ld+json">
            {JSON.stringify(data)}
        </script>
    );
}

/**
 * BreadcrumbList structured data.
 * Helps search engines understand the page hierarchy.
 */
export function BreadcrumbStructuredData({ items }: {
    items: { name: string; url: string }[];
}) {
    const data = {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: items.map((item, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: item.name,
            item: item.url,
        })),
    };

    return <StructuredDataScript data={data} />;
}

/**
 * FAQPage structured data.
 * Use on pages with FAQ sections to get rich snippets.
 */
export function FaqStructuredData({ questions }: {
    questions: { question: string; answer: string }[];
}) {
    const data = {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: questions.map((q) => ({
            '@type': 'Question',
            name: q.question,
            acceptedAnswer: {
                '@type': 'Answer',
                text: q.answer,
            },
        })),
    };

    return <StructuredDataScript data={data} />;
}

/**
 * Article structured data.
 * Use for blog posts, case studies, or detailed content pages.
 */
export function ArticleStructuredData({
    headline,
    description,
    image,
    datePublished,
    dateModified,
    author,
}: {
    headline: string;
    description: string;
    image: string;
    datePublished: string;
    dateModified?: string;
    author?: string;
}) {
    const data: Record<string, unknown> = {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline,
        description,
        image,
        datePublished,
        publisher: {
            '@type': 'Organization',
            name: 'Enterprise Platform',
            logo: {
                '@type': 'ImageObject',
                url: '/logo.svg',
            },
        },
    };

    if (dateModified) data.dateModified = dateModified;
    if (author) {
        data.author = {
            '@type': 'Organization',
            name: author,
        };
    }

    return <StructuredDataScript data={data} />;
}
