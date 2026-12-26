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

export interface AdventSurprise {
  day: string;
  icon: string;
  message: string;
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
  adventSurprises: AdventSurprise[];
  letter: LetterContent;
}

/**
 * Edit this file to customize the letter, captions, couple stories, and names for Bao Tran.
 */
export const SITE_CONTENT: SiteContent = {
  recipientName: 'Bảo Trân',
  subtitle: '',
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
      caption: 'Mong mọi điều em cố gắng đều có kết quả xứng đáng, và mọi điều em mong đều suôn sẻ. 2...3...dzô',
      xPct: 62,
      yPct: 37,
      tiltDeg: 6,
    },
    {
      id: 'mem-3',
      src: photo3,
      alt: 'Ảnh kỷ niệm 3 của Bảo Trân',
      caption: 'Moahhhhhh !!!',
      xPct: 36,
      yPct: 41,
      tiltDeg: -6,
    },
    {
      id: 'mem-4',
      src: photo4,
      alt: 'Ảnh kỷ niệm 4 của Bảo Trân',
      caption: 'Không cần phải ráng xinh trong mùa giáng sinh, vì thấy em là thấy dáng xinh',
      xPct: 64,
      yPct: 54,
      tiltDeg: 4,
    },
    {
      id: 'mem-5',
      src: photo5,
      alt: 'Ảnh kỷ niệm 5 của Bảo Trân',
      caption: 'Xinh nhất thế giới',
      xPct: 34,
      yPct: 57,
      tiltDeg: -4,
    },
    {
      id: 'mem-6',
      src: photo6,
      alt: 'Ảnh kỷ niệm 6 của Bảo Trân',
      caption: 'Đáng iu nhất thế giới',
      xPct: 50,
      yPct: 65,
      tiltDeg: 3,
    },
  ],
  coupleStories: [
    {
      id: 'childhood',
      eraLabel: 'Tuổi thơ',
      story: 'Tuyết đẹp quá',
    },
    {
      id: 'youth',
      eraLabel: 'Tuổi trẻ',
      story: 'Tuyết lạnh quá✨',
    },
    {
      id: 'middle',
      eraLabel: 'Trung niên',
      story: 'Lại một mùa đông nữa',
    },
    {
      id: 'elder',
      eraLabel: 'Về già',
      story: 'Mùa đông năm nay lạnh nhỉ♥',
    },
  ],
  adventSurprises: [
    { day: '04', icon: '🕯️', message: 'Một ngọn nến ấm cho những tối hết mệt nè' },
    { day: '12', icon: '☕', message: 'Ly cacao nóng hổi cho bé Miu đỡ lạnh tay' },
    { day: '18', icon: '🧦', message: 'Tất đỏ đựng đầy bình an cho cuối năm suôn sẻ' },
    { day: '24', icon: '🔔', message: 'Chuông Noel reo nhẹ: nhớ cười nhiều lên nha' },
    { day: '25', icon: '🎁', message: 'Quà đến trước, anh đến sau — nhớ giữ sức khỏe!' },
  ],
  letter: {
    dateLabel: 'Giáng Sinh đầu tiên • 24/12',
    heading: 'Gửi bé Miu,',
    paragraphs: [
      'Giáng sinh an lành!!! Noel đầu tiên mà hai đứa vẫn chưa đón chung được, nên ngoài cái vòng tay với bé gấu anh mua thêm vào bộ sưu tập gấu ở nhà của em, anh làm thêm quả cầu tuyết này gửi qua cho đủ bộ nheeee.',
      'Anh biết mình hay giả bộ mạnh mẽ z chứ dạo này dễ tụt mood, suy nghĩ nhiều ròi cảm xúc lại bùng lên. Có gì ấm ức hay mệt mỏi cứ nhắn hoặc đợi khi tụi mình gặp nhau rồi xả qua cho anh hết nha, đừng giữ trong lòng rồi tự làm mình buồn thêm nha iu.',
      'Cảm ơn em vì tháng đầu tiên vừa qua tự dưng làm mấy ngày bình thường của anh vui hơn. Mong là mọi chuyện khó chịu dạo này sớm dịu xuống để em thấy nhẹ đầu hơn chút.',
      'Mùa đông cũng sắp hết òi nhưng trời vẫn còn lạnh lắm, nhớ mặc cho ấm vô rồi giữ gìn sức khỏe đó bé Miu, để sức còn gặp anh nha bé. Quà đến trước - anh đến sau!',
    ],
    closing: 'Chúc bé iu một mùa Giáng Sinh thật bình an và vui vẻ,',
    signature: 'MEO',
  },
};
