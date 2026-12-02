import { toPng } from 'html-to-image';
import { saveAs } from 'file-saver';

/**
 * Rasterize a standalone SVG string into a crisp high-DPI PNG byte array
 * suitable for embedding inside Word (.docx) files.
 */
export async function svgToPngBytes(
  svgString: string,
  width: number,
  height: number,
  scale = 3
): Promise<{ bytes: Uint8Array; pixelWidth: number; pixelHeight: number }> {
  const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = (e) => reject(new Error(`SVG 图像渲染失败: ${String(e)}`));
      image.src = url;
    });

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('浏览器不支持 Canvas 2D 渲染');

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.scale(scale, scale);
    ctx.drawImage(img, 0, 0, width, height);

    const pngBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('PNG 编码失败'));
      }, 'image/png');
    });

    const arrayBuffer = await pngBlob.arrayBuffer();
    return {
      bytes: new Uint8Array(arrayBuffer),
      pixelWidth: width,
      pixelHeight: height,
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Export the rendered protocol preview DOM element as a high-resolution PNG card.
 */
export async function exportProtocolAsPng(
  elementId: string,
  fileBaseName: string
): Promise<void> {
  const node = document.getElementById(elementId);
  if (!node) {
    throw new Error('未找到实验方案预览区域');
  }
  const dataUrl = await toPng(node, {
    pixelRatio: 2.5,
    backgroundColor: '#ffffff',
    cacheBust: true,
  });
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  saveAs(blob, `${fileBaseName}.png`);
}
