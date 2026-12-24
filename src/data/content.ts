import photo1 from '../assets/photos/photo-1.webp';
import photo2 from '../assets/photos/photo-2.webp';
import photo3 from '../assets/photos/photo-3.webp';
import photo4 from '../assets/photos/photo-4.webp';
import photo5 from '../assets/photos/photo-5.webp';
import photo6 from '../assets/photos/photo-6.webp';

export interface OrnamentMemory {
  id: string;
  src: string;
  alt: string;
  caption: string;
  /** Position inside globe dome in percentages (0-100) */
  xPct: number;
  yPct: number;
  tiltDeg: number;
}

export interface CoupleStage {
  id: 'childhood' | 'youth' | 'middle' | 'elder';
  eraLabel: string;
  story: string;
}

export interface LetterContent {
  dateLabel: string;
  heading: string;
  paragraphs: string[];
  closing: string;
  signature: string;
}

export interface SiteContent {
  recipientName: string;
  subtitle: string;
  memories: OrnamentMemory[];
  coupleStories: CoupleStage[];
  letter: LetterContent;
}

/**
 * Edit this file to customize the letter, captions, couple stories, and names for Bao Tran.
 */
export const SITE_CONTENT: SiteContent = {
  recipientName: 'Bảo Trân',
  subtitle: 'Kéo nhẹ quả cầu để lắc tuyết, bấm ảnh để xem hoặc chạm vào 4 cặp đôi quanh phố tuyết nha mình.',
  memories: [
    {
      id: 'mem-1',
      src: photo1,
      alt: 'Ảnh kỷ niệm 1 của Bảo Trân',
      caption: 'Cảm ơn em vì đã xuất hiện và khiến những ngày bình thường của anh trở nên đặc biệt hơn.',
      xPct: 48,
      yPct: 25,
      tiltDeg: -5,
    },
    {
      id: 'mem-2',
      src: photo2,
      alt: 'Ảnh kỷ niệm 2 của Bảo Trân',
      caption: 'Giáng Sinh lạnh thì mặc thêm áo, mệt thì nghỉ ngơi, có chuyện gì cứ kể anh nghe nha bé.',
      xPct: 62,
      yPct: 37,
      tiltDeg: 6,
    },
    {
      id: 'mem-3',
      src: photo3,
      alt: 'Ảnh kỷ niệm 3 của Bảo Trân',
      caption: 'Mong mùa đông này sẽ đối xử với Bảo Trân thật dịu dàng.',
      xPct: 36,
      yPct: 41,
      tiltDeg: -6,
    },
    {
      id: 'mem-4',
      src: photo4,
      alt: 'Ảnh kỷ niệm 4 của Bảo Trân',
      caption: 'Mong mọi điều em cố gắng đều có kết quả xứng đáng, và mọi điều em mong đều suôn sẻ.',
      xPct: 64,
      yPct: 54,
      tiltDeg: 4,
    },
    {
      id: 'mem-5',
      src: photo5,
      alt: 'Ảnh kỷ niệm 5 của Bảo Trân',
      caption: 'Không cần lúc nào cũng phải mạnh mẽ đâu, dù ở xa nhưng lúc nào cũng có anh lắng nghe em mà!',
      xPct: 34,
      yPct: 57,
      tiltDeg: -4,
    },
    {
      id: 'mem-6',
      src: photo6,
      alt: 'Ảnh kỷ niệm 6 của Bảo Trân',
      caption: 'Tuy Noel đầu tiên chưa đón cùng nhau được, nhưng vẫn mong em thật vui và giữ mãi nụ cười này nha.',
      xPct: 50,
      yPct: 65,
      tiltDeg: 3,
    },
  ],
  coupleStories: [
    {
      id: 'childhood',
      eraLabel: 'Tuổi thơ',
      story: 'Hồi nhỏ xíu còn ngại ngùng nắm tay nhau giữa trời tuyết rơi 🧣',
    },
    {
      id: 'youth',
      eraLabel: 'Tuổi trẻ',
      story: 'Thanh xuân hẹn hò dưới đèn Noel — nhìn bé Trân cười là ấm hết mùa đông ✨',
    },
    {
      id: 'middle',
      eraLabel: 'Trung niên',
      story: 'Đi qua bao mùa bận rộn, vẫn khoác vai nhau dạo phố tuyết thật chậm 💛',
    },
    {
      id: 'elder',
      eraLabel: 'Về già',
      story: 'Chỉ mong thật lâu sau này, vẫn có thể ngồi cạnh nhau bình yên dưới ánh đèn như vầy ♥',
    },
  ],
  letter: {
    dateLabel: 'Giáng Sinh đầu tiên • 24/12',
    heading: 'Gửi Bảo Trân,',
    paragraphs: [
      'Mùa Giáng Sinh đầu tiên của tụi mình lại rơi vào lúc đang ở xa nhau, nên anh không thể gặp hay đưa quà tận tay cho em được. Vì vậy anh làm quả cầu tuyết nhỏ này gửi qua, coi như một góc Noel ấm áp anh gửi đến cho em.',
      'Cảm ơn em vì đã xuất hiện trong tháng vừa qua, vì những quan tâm nhỏ bé và cả những điều bình dị từ xa, khiến những ngày bình thường của anh trở nên đặc biệt hơn rất nhiều.',
      'Anh không dám hứa hẹn điều gì xa xôi, chỉ mong mùa đông này đối xử với em thật dịu dàng — những áp lực em đang mang sớm qua đi, mọi dự định đều thuận lợi và kết quả luôn xứng đáng với cố gắng của em.',
      'Ngoài trời lạnh thì nhớ mặc thêm áo, mệt thì nghỉ ngơi, buồn thì kể anh nghe nha. Dù đang ở xa nhau, hãy nhớ luôn có một người thương em, tự hào về em và mong sớm có dịp được đón mùa lễ cùng em.',
    ],
    closing: 'Chúc bé iu một mùa Giáng Sinh thật bình an và vui vẻ,',
    signature: 'MEO',
  },
};
