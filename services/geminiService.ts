
import { GoogleGenAI, Type } from "@google/genai";
import { AnalysisResult } from "../types";

// 模型配置
export const MODEL_CONFIG = {
  textModel: 'gemini-3-pro-preview',
  imageModel: 'gemini-3-pro-image-preview',
};

// 测试结果接口
export interface TestResult {
  success: boolean;
  error?: string;
}

// 测试文本模型连接
export const testTextModel = async (apiKey: string): Promise<TestResult> => {
  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: MODEL_CONFIG.textModel,
      contents: 'Say OK',
    });
    if (response.text) {
      return { success: true };
    }
    return { success: false, error: '响应为空' };
  } catch (error: any) {
    console.error('文本模型测试失败:', error);
    return { 
      success: false, 
      error: error.message || error.toString() 
    };
  }
};

// 测试图像模型连接
// 注意：图像生成测试会实际生成一张小图，可能需要几秒钟
export const testImageModel = async (apiKey: string): Promise<TestResult> => {
  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: MODEL_CONFIG.imageModel,
      contents: 'A white dot',
    });
    // 只要有响应就算成功
    if (response.candidates?.[0] || response.text) {
      return { success: true };
    }
    return { success: false, error: '响应为空' };
  } catch (error: any) {
    console.error('图像模型测试失败:', error);
    return { 
      success: false, 
      error: error.message || error.toString() 
    };
  }
};

export const analyzeImage = async (base64Image: string, apiKey: string): Promise<AnalysisResult> => {
  const ai = new GoogleGenAI({ apiKey });
  
  const response = await ai.models.generateContent({
    model: MODEL_CONFIG.textModel,
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: 'image/jpeg',
            data: base64Image.split(',')[1],
          },
        },
        {
          text: `You are a professional image analysis expert. Analyze the uploaded image and generate a highly detailed prompt for a high-end AI image generator.
          
          Output MUST be JSON with:
          - subject: Describe the subject's appearance and posture.
          - style: Reference artistic styles and lighting.
          - scene: Background and environmental atmosphere.
          - colorTone: Palette and shadow interplay.
          - composition: Framing and visual flow.
          - lens: Technical specs (bokeh, angle).
          - details: Minute textures.
          - fullPrompt: A comprehensive English prompt (200+ words) optimized for 'gemini-3-pro-image-preview' at 2K resolution, 9:16.`
        }
      ]
    },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          subject: { type: Type.STRING },
          style: { type: Type.STRING },
          scene: { type: Type.STRING },
          colorTone: { type: Type.STRING },
          composition: { type: Type.STRING },
          lens: { type: Type.STRING },
          details: { type: Type.STRING },
          fullPrompt: { type: Type.STRING },
        },
        required: ["subject", "style", "scene", "colorTone", "composition", "lens", "details", "fullPrompt"],
      }
    }
  });

  return JSON.parse(response.text || "{}") as AnalysisResult;
};

export const generateProfessionalImage = async (prompt: string, apiKey: string): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey });
  
  const response = await ai.models.generateContent({
    model: MODEL_CONFIG.imageModel,
    contents: {
      parts: [{ text: prompt }],
    },
    config: {
      imageConfig: {
        aspectRatio: "9:16",
        imageSize: "2K"
      }
    },
  });

  let imageUrl = '';
  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      imageUrl = `data:image/png;base64,${part.inlineData.data}`;
      break;
    }
  }

  if (!imageUrl) throw new Error("图像生成失败。请确保您的 API 项目有权访问 Gemini 3 Pro Image。");
  return imageUrl;
};

export const generateViralCopy = async (prompt: string, analysis: AnalysisResult, apiKey: string): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey });
  
  const systemInstruction = `你是一位深谙中老年人群心理的爆款文案写手。
要求：
- 简体中文，50-80字
- 语言朴实真诚，像跟老朋友唠家常
- 多用感叹词（哎呀、真是、太棒了、值得收藏）
- 可以加入人生感悟、岁月感慨
- 可以加入祝福的花语
- 表达对美好生活的向往和珍惜
- 标题要吸引眼球但不浮夸
- 结尾加3个接地气的标签
- 严禁使用AI味道的词汇
- 生成内容直接可复制，不要"正文：""标签："的类似文字
- 只要正文和标签
- 基于画面内容：${analysis.subject}，场景：${analysis.scene}`;

  const response = await ai.models.generateContent({
    model: MODEL_CONFIG.textModel,
    contents: `基于分析内容，写一段适合中老年人群转发分享的走心文案，要有生活气息和人情味。`,
    config: {
      systemInstruction,
      temperature: 1.0
    }
  });

  return response.text || "";
};

// 生成一句话评论
export const generateComment = async (analysis: AnalysisResult, apiKey: string): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey });
  
  const systemInstruction = `你是一位热心的中老年网友，看到朋友分享的图片要留言评论。
要求：
- 简体中文，15-25字
- 一句话，简短走心
- 语气亲切自然，像朋友间的互动
- 可以夸赞、祝福、感慨或表达羡慕
- 常用语气词（真好、太美了、羡慕、赞、棒）
- 不加表情符号
- 直接输出评论内容，不要任何前缀
- 基于画面：${analysis.subject}`;

  const response = await ai.models.generateContent({
    model: MODEL_CONFIG.textModel,
    contents: '写一条简短的评论',
    config: {
      systemInstruction,
      temperature: 1.0
    }
  });

  return response.text || "";
};

// 生成治愈文案
export const generateHealingCopy = async (analysis: AnalysisResult, apiKey: string): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey });
  
  const systemInstruction = `你是一位温暖治愈系文案作家。
要求：
- 简体中文，30-50字
- 文字温柔治愈，能触动人心
- 像一句温暖的话语，给人力量和安慰
- 可以是对生活的感悟、对美好的期待
- 文字优美但不矫情，真挚动人
- 适合配图发朋友圈
- 不要标签，只要纯文字
- 直接输出内容，不要任何前缀
- 基于画面意境：${analysis.subject}，${analysis.scene}`;

  const response = await ai.models.generateContent({
    model: MODEL_CONFIG.textModel,
    contents: '写一句治愈温暖的文案',
    config: {
      systemInstruction,
      temperature: 1.0
    }
  });

  return response.text || "";
};
