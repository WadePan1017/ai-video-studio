import type { AIProvider } from '../store/useStore'
import type { Platform } from '../types'
import { generateWithMiMo, type StoryboardResult } from './mimo'
import { generateWithDeepSeek } from './deepseek'
import { buildPromptForShot } from './promptTemplates'

export type { StoryboardResult }

interface GenerateStoryboardOptions {
  provider: AIProvider
  idea: string
  platform: Platform
  shotCount: number
  apiKey: string
  deepSeekApiKey?: string
  onChunk?: (text: string) => void
}

export async function generateStoryboard({
  provider,
  idea,
  platform,
  apiKey,
  deepSeekApiKey,
  onChunk,
}: GenerateStoryboardOptions): Promise<StoryboardResult & { fallback?: boolean; error?: string }> {
  if (provider === 'mimo' && apiKey) {
    try {
      return await generateWithMiMo(apiKey, idea, platform, onChunk || (() => {}))
    } catch (err) {
      console.error('MiMo API failed, falling back to mock:', err)
      const msg = err instanceof Error ? err.message : String(err)
      return { ...generateMockStoryboard(idea, 10, platform), fallback: true, error: msg }
    }
  }

  if (provider === 'deepseek' && deepSeekApiKey) {
    try {
      return await generateWithDeepSeek(deepSeekApiKey, idea, platform, onChunk || (() => {}))
    } catch (err) {
      console.error('DeepSeek API failed, falling back to mock:', err)
      const msg = err instanceof Error ? err.message : String(err)
      return { ...generateMockStoryboard(idea, 10, platform), fallback: true, error: msg }
    }
  }

  return generateMockStoryboard(idea, 10, platform)
}

function generateMockStoryboard(idea: string, shotCount: number, platform: Platform): StoryboardResult {
  const story = {
    title: idea.slice(0, 20) || '未命名故事',
    description: idea,
    genre: '悬疑/奇幻',
    tone: '紧张、温暖',
  }

  const characters = [
    {
      name: '林昊', age: '25', personality: '内向、善良、有些社恐',
      appearance: '普通长相，戴眼镜，穿着随意', clothing: '程序员风格，格子衫、牛仔裤',
      speakingStyle: '自言自语，逻辑性强',
      prompt: 'a 25-year-old chinese man with glasses, casual clothes, programmer style, gentle expression',
    },
    {
      name: '苏晴', age: '24', personality: '开朗、热情、有正义感',
      appearance: '长发，笑容温暖', clothing: '护士服或休闲装',
      speakingStyle: '直爽，偶尔毒舌',
      prompt: 'a 24-year-old chinese woman with long hair, warm smile, nurse outfit, bright eyes',
    },
  ]

  const scenes = [
    { name: '林昊的公寓', location: '室内', timeOfDay: '夜晚', weather: '晴朗', mood: '孤独', description: '杂乱的程序员居所，外卖盒堆积，电脑屏幕发光', imagePrompt: '', videoPrompt: '' },
    { name: '地铁站', location: '公共交通', timeOfDay: '早晨', weather: '阴天', mood: '压抑', description: '早高峰的地铁站，人来人往，灯光惨白', imagePrompt: '', videoPrompt: '' },
    { name: '医院走廊', location: '医院', timeOfDay: '下午', weather: '室内', mood: '沉重', description: '白色调的医院走廊，消毒水气味，脚步声回响', imagePrompt: '', videoPrompt: '' },
  ]

  const shotDescriptions = [
    '主角在地铁站醒来，发现周围人头顶都有发光的数字',
    '主角看到一位老人头顶显示倒计时，数字在倒数',
    '主角在公司偷看同事的倒计时，发现都是正常数字',
    '主角在咖啡店遇到女主角，她的倒计时显示乱码',
    '主角开始跟踪女主角，发现她的倒计时一直在变化',
    '女主角发现主角在跟踪，转身质问',
    '主角鼓起勇气告诉女主角关于倒计时的事',
    '女主角半信半疑，带主角去医院验证',
    '主角在医院看到很多病人的倒计时都很短，心碎',
    '主角站在天台，看着城市灯光，做出决定',
  ]

  const shotDialogues = [
    '"什么...这是什么？"', '"不...这不可能..."', '"只有我能看到吗？"',
    '"你的...算了，没什么"', '"为什么她的数字在变？"', '"你是谁？为什么跟着我？"',
    '"我知道这很疯狂，但我能看到...时间"', '"如果你说的是真的，那医院里应该..."',
    '"原来...是这样的吗"', '"既然看到了，就不能假装不知道"',
  ]

  const shotCameraMovements = [
    '主观视角，缓慢扫过人群', '特写老人头顶的数字，切到主角惊恐的表情',
    '过肩镜头，主角视角扫过办公室', '双人中景，焦点在两人之间切换',
    '跟拍镜头，保持一定距离', '正反打，两人对峙', '近景，主角认真的表情',
    '跟拍两人走进医院', '缓慢推进，主角眼含泪水', '大远景，主角的背影，城市夜景',
  ]

  const shotSceneIndices = [1, 1, 0, 0, 2, 0, 0, 2, 2, 0]
  const shotCharIndices = [0, 0, 0, 1, 1, 1, 0, 1, 0, 0]
  const durations = ['5s', '4s', '6s', '5s', '4s', '5s', '6s', '4s', '7s', '5s']

  const shots = Array.from({ length: Math.min(shotCount, 10) }, (_, i) => ({
    label: `第${i + 1}镜`, shotNumber: i + 1,
    description: shotDescriptions[i] || `第${i + 1}个镜头`,
    dialogue: shotDialogues[i] || '', cameraMovement: shotCameraMovements[i] || '',
    duration: durations[i] || '5s', imagePrompt: '', videoPrompt: '',
  }))

  shots.forEach((shot, i) => {
    const ctx = { shot, characters, scenes, relevantCharacter: characters[shotCharIndices[i]], relevantScene: scenes[shotSceneIndices[i]] }
    const prompts = buildPromptForShot(platform, ctx)
    shot.imagePrompt = prompts.imagePrompt
    shot.videoPrompt = prompts.videoPrompt
  })

  scenes.forEach(scene => {
    const ctx = { shot: { label: '', shotNumber: 0, description: scene.description, dialogue: '', cameraMovement: '全景', duration: '0s' }, characters, scenes, relevantScene: scene }
    const prompts = buildPromptForShot(platform, ctx)
    scene.imagePrompt = prompts.imagePrompt
    scene.videoPrompt = prompts.videoPrompt
  })

  return { story, characters, scenes, shots }
}
