export interface Photo { url: string; caption?: string; }
export interface Album { id: string; title: string; description: string; cover: string; homeCoverPosition?: string; date: string; photos: Photo[]; }

export const albums: Album[] = [
  {
    "id": "beauty-girl",
    "title": "夏祈^",
    "description": "萌萌萌萌萌萌萌翻了的夏祈^",
    "cover": "/photos/夏祈^3.png",
    "homeCoverPosition": "center 24%",
    "date": "2026.12.7",
    "photos": [
      {
        "url": "/photos/夏祈^2.png",
        "caption": "夏祈^"
      },
      {
        "url": "/photos/夏祈^1.png",
        "caption": "夏祈^"
      }
    ]
  },
  {
    "id": "university-tour",
    "title": "江西理工大学",
    "description": "江西理工大学校园夕阳美景",
    "cover": "/photos/江理夕阳 (1).jpg",
    "date": "2025.10",
    "photos": [
      {
        "url": "/photos/江理夕阳 (2).jpg",
        "caption": "江理夕阳"
      },
      {
        "url": "/photos/江理夕阳 (3).jpg",
        "caption": "江理夕阳"
      },

    ]
  }
];
