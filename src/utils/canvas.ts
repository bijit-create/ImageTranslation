import { TranslationBox } from '../services/gemini';
import { Language } from '../constants';

const LANGUAGE_FONTS: Record<string, string> = {
  hindi: '"Noto Sans Devanagari", sans-serif',
  marathi: '"Noto Sans Devanagari", sans-serif',
  sanskrit: '"Noto Sans Devanagari", sans-serif',
  bengali: '"Noto Sans Bengali", sans-serif',
  assamese: '"Noto Sans Bengali", sans-serif',
  gujarati: '"Noto Sans Gujarati", sans-serif',
  kannada: '"Noto Sans Kannada", sans-serif',
  malayalam: '"Noto Sans Malayalam", sans-serif',
  odia: '"Noto Sans Oriya", sans-serif',
  tamil: '"Noto Sans Tamil", sans-serif',
  telugu: '"Noto Sans Telugu", sans-serif',
  punjabi: '"Noto Sans Gurmukhi", sans-serif',
  urdu: '"Noto Sans Arabic", sans-serif',
};

export function drawTranslatedImage(
  canvas: HTMLCanvasElement,
  imageSource: string | HTMLImageElement,
  translations: TranslationBox[],
  targetLanguage: Language,
  useCleanBackground: boolean = false,
  onComplete?: () => void
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const fontStack = LANGUAGE_FONTS[targetLanguage.name.toLowerCase()] || 'sans-serif';

  const render = (img: HTMLImageElement) => {
    // Set canvas dimensions to match image
    canvas.width = img.width;
    canvas.height = img.height;

    if (useCleanBackground && translations.length > 0) {
      // Use the background color from the first text block as the canvas background
      ctx.fillStyle = translations[0].backgroundColor || '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    } else {
      // Draw original image
      ctx.drawImage(img, 0, 0);
    }

    // Process each translation box
    translations.forEach((box) => {
      const [ymin, xmin, ymax, xmax] = box.box2d;
      
      // Convert 0-1000 coordinates to actual pixel coordinates
      const x = (xmin / 1000) * img.width;
      const y = (ymin / 1000) * img.height;
      const w = ((xmax - xmin) / 1000) * img.width;
      const h = ((ymax - ymin) / 1000) * img.height;

      // Erase original text by filling with background color
      if (!box.isTransparent && !useCleanBackground) {
        // Use maskPadding to scale the clearing area
        const paddingMultiplier = box.maskPadding || 1;
        const paddingX = Math.max(4, w * 0.05) * paddingMultiplier;
        const paddingY = Math.max(2, h * 0.08) * paddingMultiplier;
        ctx.fillStyle = box.backgroundColor || '#ffffff';
        ctx.fillRect(x - paddingX, y - paddingY, w + paddingX * 2, h + paddingY * 2);
      }

      // Draw translated text
      ctx.fillStyle = box.textColor || '#000000';
      
      const lines = (box.translatedText || '').split('\n');
      const lineCount = lines.length;
      
      // Indic scripts often need more vertical space for matras
      let fontSize = (h / lineCount) * 0.8; 
      ctx.font = `bold ${fontSize}px ${fontStack}`;
      
      // Find widest line
      const getMaxWidth = () => Math.max(...lines.map(line => ctx.measureText(line).width));
      
      const isVertical = h > w * 1.5 && lineCount === 1;
      const targetWidth = isVertical ? h : w;
      
      // Shrink font size until it fits width
      const minFontSize = Math.max(4, (h / lineCount) * 0.3);
      while (getMaxWidth() > targetWidth && fontSize > minFontSize) {
        fontSize -= 0.5;
        ctx.font = `bold ${fontSize}px ${fontStack}`;
      }

      // Apply font size multiplier if provided
      if (box.fontSizeMultiplier) {
        fontSize *= box.fontSizeMultiplier;
        ctx.font = `bold ${fontSize}px ${fontStack}`;
      }

      // Handle alignment and rotation
      ctx.save();
      
      if (isVertical) {
        // Center of the box
        const centerX = x + w / 2;
        const centerY = y + h / 2;
        ctx.translate(centerX, centerY);
        ctx.rotate(-Math.PI / 2); // Rotate 90 deg counter-clockwise for Y-axis style
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(lines[0], 0, 0);
      } else {
        ctx.textAlign = (box.alignment as CanvasTextAlign) || 'left';
        ctx.textBaseline = 'middle';
        
        const lineHeight = h / lineCount;
        const startY = y + lineHeight / 2;

        lines.forEach((line, i) => {
          let textX = x;
          if (ctx.textAlign === 'center') {
            textX = x + w / 2;
          } else if (ctx.textAlign === 'right') {
            textX = x + w;
          }
          ctx.fillText(line, textX, startY + (i * lineHeight));
        });
      }
      
      ctx.restore();
    });

    if (onComplete) onComplete();
  };

  if (imageSource instanceof HTMLImageElement) {
    if (imageSource.complete) {
      render(imageSource);
    } else {
      imageSource.onload = () => render(imageSource);
    }
  } else {
    const img = new Image();
    img.onload = () => render(img);
    img.src = imageSource;
  }
}
