#!/usr/bin/env python3
# pip install requests tqdm
import requests
import json
import re
import time
import random
from pathlib import Path
from tqdm import tqdm

JSON_FILE = '/static/moviesData/douban_movies.json'
SAVE_DIR = Path('static/img/posters')
# 创建目录
SAVE_DIR.mkdir(parents=True, exist_ok=True)


def safe_name(title: str) -> str:
    """生成安全的文件名，限制长度"""
    # 去掉特殊字符，限制文件名长度
    clean_title = re.sub(r'[\\/:*?"<>|]', '_', title).strip()
    # 限制文件名长度（避免系统限制）
    if len(clean_title) > 100:
        clean_title = clean_title[:100]
    return clean_title


def download_one(url: str, save_path: Path) -> bool:
    """下载单张海报"""
    if save_path.exists():
        return True

    try:
        # 使用代理访问豆瓣图片
        if 'doubanio.com' in url:
            proxy_url = f"https://images.weserv.nl/?url={url.replace('https://', '')}"
            url = proxy_url

        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
            'Referer': 'https://movie.douban.com/'
        }

        resp = requests.get(url, headers=headers, timeout=20)
        resp.raise_for_status()

        # 检查图片格式
        if len(resp.content) < 1000:  # 太小的文件可能是错误页面
            print(f'⚠️ 图片太小，可能下载失败: {save_path.name}')
            return False

        save_path.write_bytes(resp.content)
        return True

    except Exception as e:
        print(f'❌ 下载失败 {url} -> {e}')
        return False


def main():
    # 读取电影数据
    try:
        with open(JSON_FILE, 'r', encoding='utf-8') as f:
            movies = json.load(f)
        print(f'📚 读取到 {len(movies)} 部电影数据')
    except Exception as e:
        print(f'❌ 读取JSON文件失败: {e}')
        return

    success = 0
    failed_movies = []

    for movie in tqdm(movies, desc='下载海报'):
        title = movie.get('title', 'unknown')
        url = movie.get('img_src') or movie.get('poster')

        if not url:
            print(f'⚠️ 跳过无图片URL的电影: {title}')
            failed_movies.append(title)
            continue

        # 使用豆瓣ID作为文件名更可靠
        douban_id = movie.get('douban_id') or movie.get('url', '').split('/')[-2]
        if douban_id and douban_id.isdigit():
            filename = f"{douban_id}.jpg"
        else:
            filename = f"{safe_name(title)}.jpg"

        save_path = SAVE_DIR / filename

        if download_one(url, save_path):
            success += 1
        else:
            failed_movies.append(title)

        # 随机延迟，避免请求过快
        time.sleep(random.uniform(0.3, 0.8))

    print(f'\n✅ 下载完成！')
    print(f'📊 成功: {success}/{len(movies)}')

    if failed_movies:
        print(f'❌ 失败 {len(failed_movies)} 部电影:')
        for title in failed_movies:
            print(f'   - {title}')


if __name__ == '__main__':
    main()

