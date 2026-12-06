import { Fancybox } from "@fancyapps/ui";
import { MDXProvider } from "@mdx-js/react";
import dayjs from "dayjs";
import timezone from "dayjs/plugin/timezone";
import utc from "dayjs/plugin/utc";
import { graphql, HeadProps, Link, PageProps } from "gatsby";
import * as React from "react";

import SEO from "../components/seo";
import Tag from "../components/tag";
import { CATEGORY_GRADIENT_CLASSNAME } from "../constants/post";
import useMermaid from "../hooks/useMermaid";
import components from "../mdx/components";
import { matchPostRoute } from "../utils/post";

dayjs.extend(utc);
dayjs.extend(timezone);

type PostPageData = {
  mdx: Pick<MdxNode, "excerpt" | "frontmatter"> & {
    fields: Pick<MdxNode["fields"], "isDraft">;
  };
};

type PostPageContext = Pick<MdxNode, "id">;

const PostTemplate: React.FC<PageProps<PostPageData, PostPageContext>> = ({
  children,
  data,
}) => {
  const {
    mdx: {
      fields: { isDraft },
      frontmatter: {
        title,
        date: dateString,
        updated: updatedDateString,
        categories,
        tags,
        timeliness,
      },
    },
  } = data;

  const articleRef = React.useRef<HTMLElement>(null);

  const date = dayjs.utc(dateString).tz("Asia/Shanghai");
  const updatedDate = updatedDateString
    ? dayjs.utc(updatedDateString).tz("Asia/Shanghai")
    : date;
  const [today, setToday] = React.useState<dayjs.Dayjs | null>(null);
  const diffDays = today !== null ? today.diff(updatedDate, "days") : null;
  const timelinessDays = typeof timeliness === "number" ? timeliness : 365;
  const showTimelinessWarning =
    diffDays !== null && timelinessDays >= 0 && diffDays >= timelinessDays;

  React.useEffect(() => {
    React.startTransition(() => setToday(dayjs().tz("Asia/Shanghai")));
  }, []);

  //#region 初始化博客页面的图片预览功能
  React.useEffect(() => {
    const optimizedImageLinks =
      articleRef.current?.querySelectorAll<HTMLLinkElement>(
        "a.gatsby-resp-image-link",
      );
    optimizedImageLinks?.forEach((link) => {
      const image = link.children.item(1) as HTMLImageElement;
      link.setAttribute("data-fancybox", "gallery");
      link.setAttribute("data-caption", image.alt);
    });

    Fancybox.bind("[data-fancybox]", {
      on: {
        initLayout: (instance) => {
          instance
            .getContainer()
            ?.setAttribute(
              "theme",
              document.documentElement.dataset.theme ?? "light",
            );
        },
      },
    });
    return () => Fancybox.unbind("[data-fancybox]");
  }, []);
  //#endregion

  //#region 按需加载三方库
  useMermaid(articleRef);
  ////#endregion

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-y-12">
      <div className="flex flex-col gap-4">
        {categories?.length && (
          <Link
            to={`/categories/${encodeURIComponent(categories[0])}`}
            className="
              w-fit rounded-sm bg-background-lighter px-3 py-2 leading-normal
              transition-opacity
              hover:opacity-75
            "
          >
            <span
              className={`
                cursor-pointer bg-linear-to-tr/srgb from-0% via-40% to-90%
                bg-clip-text text-lg leading-none font-bold text-transparent
                ${CATEGORY_GRADIENT_CLASSNAME[categories[0]] ?? ""}
              `}
            >
              {categories[0]}
            </span>
          </Link>
        )}
        <h1 className="text-3xl font-bold">{title}</h1>
        <div
          className="
            flex flex-col gap-2 item-secondary
            lg:flex-row
          "
        >
          {dateString && (
            <span
              title={`首次发布于：${date.format("YYYY-MM-DD HH:mm:ss [UTC+8]")}\n最后更新于：${updatedDate.format("YYYY-MM-DD HH:mm:ss [UTC+8]")}`}
            >
              {date.format("MM 月 DD 日 YYYY 年")}
            </span>
          )}
          {tags?.length && (
            <div
              className="
                flex flex-1 flex-wrap gap-2
                lg:before:content-['•']
              "
            >
              {tags.map((tag) => (
                <Tag
                  key={tag}
                  name={tag}
                  className="item-selectable item-secondary"
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <article ref={articleRef} className="heti post-entry">
        {isDraft && (
          <div className="markdown-alert markdown-alert-caution">
            <p className="markdown-alert-title">非最终版本</p>
            <p>
              这是一篇<strong>尚未正式发布</strong>
              的博客，内容可能暂不完善或随时发生大幅调整，建议您仔细评估文章的可靠性。
            </p>
          </div>
        )}
        {showTimelinessWarning && diffDays !== null && (
          <div className="markdown-alert markdown-alert-warning">
            <p className="markdown-alert-title">信息可能已更新</p>
            <p>
              这是一篇最后更新于{" "}
              <strong>
                <span className="print:hidden">{diffDays} 天前</span>
                <span
                  className="
                    hidden
                    print:inline
                  "
                >
                  {updatedDate.format("YYYY 年 MM 月 DD 日")}
                </span>
              </strong>
              的博客，内容可能随着时间的推移而变得不再适用，建议您仔细评估文章的有效性。
            </p>
          </div>
        )}
        <MDXProvider components={components}>{children}</MDXProvider>
      </article>
    </div>
  );
};

export const query = graphql`
  query ($id: String!) {
    mdx(id: { eq: $id }) {
      excerpt(pruneLength: 200)
      fields {
        isDraft
      }
      frontmatter {
        description
        banner {
          publicURL
          childImageSharp {
            gatsbyImageData
          }
        }
        categories
        tags
        title
        date
        updated
        timeliness
      }
    }
  }
`;

export const Head = ({
  data,
  location,
}: HeadProps<PostPageData, PostPageContext>) => {
  const { title, banner, description } = data.mdx.frontmatter;
  const { excerpt } = data.mdx;
  const { isAboutMe: isProfile } = matchPostRoute(location.pathname);

  return (
    <SEO
      title={String(title)}
      description={description ?? excerpt}
      image={banner?.publicURL}
      pathname={location.pathname}
      type={isProfile ? "profile" : "article"}
    >
      {data.mdx.fields.isDraft && <meta name="robots" content="noindex" />}
    </SEO>
  );
};

export default PostTemplate;
