const express = require('express');
const path = require('path');

const app = express();
app.use(express.json());
app.use(express.static('public', {
  setHeaders: (res, filePath) => {
    if (filePath.endsWith('.json')) {
      res.setHeader('Content-Type', 'application/manifest+json');
    }
    if (filePath.endsWith('.js')) {
      res.setHeader('Content-Type', 'application/javascript');
    }
  }
}));

// DeepSeek API 配置（你的 API key）
const API_KEY = 'sk-ce4b1698bb1d450eb8bbc5a1f9cd12a1';
const BASE_URL = 'https://api.deepseek.com/anthropic';
const MODEL = 'deepseek-v4-pro';

// 文案模板 prompt
const TEMPLATES = {
 种草: `你是一个小红书爆款文案专家。请根据以下信息，生成一篇小红书种草文案。

要求：
- 标题要有爆款感，使用emoji，控制在20字以内
- 正文分点列出，每点用emoji开头
- 语气亲切、真实，像朋友推荐
- 结尾加上3-5个相关话题标签
- 总字数200-300字

产品/主题：{topic}
关键词：{keywords}
目标受众：{audience}`,

 干货: `你是一个小红书知识分享博主。请根据以下主题，生成一篇干货分享文案。

要求：
- 标题用"保姆级""手把手"等干货感词汇，带emoji
- 正文用"1️⃣2️⃣3️⃣"分步骤
- 语言简洁有力，有干货感
- 结尾加上"建议收藏""转发给需要的人"等引导语
- 加上3-5个话题标签

分享主题：{topic}
核心知识点：{keywords}
目标受众：{audience}`,

 好物推荐: `你是一个小红书好物推荐博主。请推荐以下产品，写一篇好物推荐文案。

要求：
- 标题突出价格/效果/性价比，带emoji
- 正文包含：外观描述、使用感受、对比同类产品、适合人群
- 语气真实，不要过度营销
- 结尾加3-5个话题标签
- 总字数200-300字

推荐产品：{topic}
产品特点：{keywords}
目标受众：{audience}`,

 探店: `你是一个小红书探店博主。请为以下店铺/地点写一篇探店文案。

要求：
- 标题有"宝藏""绝了""必去"等探店热词，带emoji
- 正文包含：地址、环境、必点/必买、人均消费、排队情况
- 语气兴奋、真实，像闺蜜分享
- 结尾加3-5个话题标签
- 总字数200-300字

店铺/地点：{topic}
特色：{keywords}
目标受众：{audience}`,

 vlog: `你是一个小红书vlog博主。请为以下主题写一篇vlog文案/脚本。

要求：
- 标题有"治愈""沉浸式""和我一起"等vlog热词
- 正文以时间线展开，带画面感描述
- 语气轻松治愈
- 结尾加3-5个话题标签
- 总字数200-300字

vlog主题：{topic}
素材/场景：{keywords}
目标受众：{audience}`
};

app.post('/api/generate', async (req, res) => {
  const { topic, keywords, audience, template } = req.body;

  if (!topic) {
    return res.status(400).json({ error: '请输入主题或产品' });
  }

  const promptTemplate = TEMPLATES[template] || TEMPLATES['种草'];
  const prompt = promptTemplate
    .replace('{topic}', topic)
    .replace('{keywords}', keywords || topic)
    .replace('{audience}', audience || '小红书用户');

  try {
    const response = await fetch(`${BASE_URL}/v1/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 1024,
        messages: [
          { role: 'user', content: prompt }
        ]
      })
    });

    if (!response.ok) {
      const err = await response.text();
      console.error('=== API Error ===');
      console.error('Status:', response.status);
      console.error('Body:', err);
      return res.status(500).json({ error: `API调用失败(${response.status}): ${err.slice(0, 200)}` });
    }

    const data = await response.json();
    // DeepSeek 返回多个 content 块（thinking + text），找到 text 块
    const textBlock = data.content?.find(c => c.type === 'text');
    const content = textBlock?.text || data.choices?.[0]?.message?.content || '生成失败，请重试';

    res.json({ content });
  } catch (e) {
    console.error('=== Request Error ===');
    console.error(e.message);
    console.error(e.stack);
    res.status(500).json({ error: '网络错误，请检查网络后重试' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🔥 小红书文案生成器已启动: http://localhost:${PORT}`);
});
