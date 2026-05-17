import requests
import json
import asyncio
import aiohttp
from lxml import etree

headers = {
    "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36"
}

# 获取每一页25个电影的url
def get_movie_urls(html):
    et = etree.HTML(html)
    movie_urls = et.xpath("//div[@class='hd']/a/@href")
    return movie_urls

async def get_html(session, url, page=None, is_detail=False):
    try:
        async with session.get(url, headers=headers) as response:
            if response.status == 200:
                html = await response.text()
                if is_detail:
                    print(f"成功获取电影详细页面: {url}")
                else:
                    print(f"成功获取第{page}页数据")
                return html, page, url if is_detail else None
            else:
                print(f"请求失败，状态码: {response.status}, URL: {url}")
                return None, page, url if is_detail else None
    except Exception as e:
        print(f"请求异常: {e}, URL: {url}")
        return None, page, url if is_detail else None

async def parse_detail_html(html: str, movie_url: str):
    """解析电影详细页面"""
    try:
        et = etree.HTML(html)

        # 排名
        top = et.xpath('//*[@id="content"]/div[1]/span[1]/text()')
        top = top[0] if top else "未知"

        # 电影标题
        title = et.xpath("//span[@property='v:itemreviewed']/text()")
        title = title[0] if title else "未知"

        # 评分
        rating = et.xpath("//strong[@property='v:average']/text()")
        rating = rating[0] if rating else "0"

        # 评价人数
        rating_count = et.xpath("//span[@property='v:votes']/text()")
        rating_count = rating_count[0] if rating_count else "0"

        # 导演
        directors = et.xpath("//a[@rel='v:directedBy']/text()")
        director = " / ".join(directors) if directors else "未知"

        # 演员
        actors = et.xpath("//a[@rel='v:starring']/text()")
        actors = " / ".join(actors) if actors else "未知"

        # 类型
        genres = et.xpath("//span[@property='v:genre']/text()")
        genre = " / ".join(genres) if genres else "未知"

        # 上映日期
        release_date = et.xpath("//span[@property='v:initialReleaseDate']/text()")
        release_date = release_date[0] if release_date else "未知"

        # 片长
        runtime = et.xpath("//span[@property='v:runtime']/text()")
        runtime = runtime[0] if runtime else "未知"

        # 简介
        summary = et.xpath("//span[@property='v:summary']/text()")
        summary = summary[0].strip() if summary else "暂无简介"

        # 制片国家/地区
        country = et.xpath("//span[contains(text(), '制片国家/地区:')]/following-sibling::text()")
        country = country[0].strip() if country else "未知"

        # 语言
        language = et.xpath("//span[contains(text(), '语言:')]/following-sibling::text()")
        language = language[0].strip() if language else "未知"

        # 图片网页链接
        img_src = et.xpath("//img/@src")
        img_src = img_src[0] if img_src else "未知"

        movie_data = {
            'top': top,
            'title': title,
            'rating': rating,
            'rating_count': rating_count,
            'director': director,
            'actors': actors,
            'genre': genre,
            'release_date': release_date,
            'runtime': runtime,
            'summary': summary,
            'country': country,
            'language': language,
            'img_src': img_src,
        }
        print(f"解析完成: {title}")
        return movie_data

    except Exception as e:
        print(f"解析详细页面出错: {e}")
        return None

async def main():
    all_movies_data = []
    async with aiohttp.ClientSession() as session:
        list_tasks = []
        for i in range(10):  # 0-9, 共10页
            url = f"https://movie.douban.com/top250?start={i * 25}&filter="
            list_tasks.append(get_html(session, url, i + 1))

        list_results = await asyncio.gather(*list_tasks)
        all_movie_urls = []
        for html, page, _ in list_results:
            if html:
                movie_urls = get_movie_urls(html)
                all_movie_urls.extend(movie_urls)
                print(f"第{page}页提取到 {len(movie_urls)} 个电影链接")

        print(f"总共获取到 {len(all_movie_urls)} 个电影链接")

        detail_tasks = []
        for movie_url in all_movie_urls:
            detail_tasks.append(get_html(session, movie_url, is_detail=True))
            await asyncio.sleep(1)  # 增加延迟防止被封IP

        detail_results = await asyncio.gather(*detail_tasks)
        parse_tasks = []
        for html, _, movie_url in detail_results:
            if html:
                parse_tasks.append(parse_detail_html(html, movie_url))
                await asyncio.sleep(0.2)  # 可选延迟

        all_movies = await asyncio.gather(*parse_tasks)
        all_movies_data = [movie for movie in all_movies if movie is not None]

    all_movies_data.sort(key=lambda x: float(x['rating']), reverse=True)
    with open('static/moviesData/douban_movies.json', 'w', encoding='utf-8') as f:
        json.dump(all_movies_data, f, ensure_ascii=False, indent=2)

    print(f"爬取完成！共获取 {len(all_movies_data)} 部电影数据")
    print("数据已保存到 douban_movies.json")
    print("\n=== 前5部电影信息 ===")
    for i, movie in enumerate(all_movies_data[:5]):
        print(f"{i + 1}. {movie['title']}")
        print(f"   评分: {movie['rating']} | 评价人数: {movie['rating_count']}")
        print(f"   导演: {movie['director']}")
        print(f"   类型: {movie['genre']}")
        print(f"   上映: {movie['release_date']}")
        print()

if __name__ == '__main__':
    asyncio.run(main())