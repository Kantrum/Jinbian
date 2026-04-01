import Dypnsapi20170525, * as $Dypnsapi20170525 from '@alicloud/dypnsapi20170525';
import OpenApi, * as $OpenApi from '@alicloud/openapi-client';
import dotenv from 'dotenv';

dotenv.config();

/**
 * 初始化阿里云号码认证客户端 (Dypns)
 */
export function createClient(): Dypnsapi20170525 {
  const config = new $OpenApi.Config({
    accessKeyId: process.env.ALICLOUD_ACCESS_KEY_ID,
    accessKeySecret: process.env.ALICLOUD_ACCESS_KEY_SECRET,
    endpoint: process.env.ALICLOUD_SMS_ENDPOINT || 'dypnsapi.aliyuncs.com',
  });
  // 注意：在 ESM 环境下，阿里 SDK 的类通常在 .default 中
  return new (Dypnsapi20170525 as any).default(config);
}

/**
 * 发送号码认证短信验证码 (SendSmsVerifyCode)
 * @param phone 手机号
 * @param code 验证码
 */
export async function sendSMSCode(phone: string, code: string): Promise<boolean> {
  // 如果没有配置 Key，则直接返回 true (保持演示模式)
  if (!process.env.ALICLOUD_ACCESS_KEY_ID || !process.env.ALICLOUD_ACCESS_KEY_SECRET) {
    console.warn('[ALICLOUD-DYPNS] 未配置 AccessKey，跳过短信发送，仅打印验证码');
    console.log(`[ALICLOUD-DYPNS] 虚拟验证码至 ${phone}: ${code}`);
    return true;
  }

  const client = createClient();
  const sendSmsRequest = new $Dypnsapi20170525.SendSmsVerifyCodeRequest({
    phoneNumber: phone, // 号码认证接口使用 phoneNumber (单数)
    signName: process.env.ALICLOUD_SMS_SIGN_NAME,
    templateCode: process.env.ALICLOUD_SMS_TEMPLATE_CODE,
    templateParam: JSON.stringify({ code, min: "5" }), // 匹配模板 {"code":"##code##","min":"5"}
  });

  console.log('[ALICLOUD-DYPNS] 发送参数:', {
    phoneNumber: phone,
    signName: process.env.ALICLOUD_SMS_SIGN_NAME,
    templateCode: process.env.ALICLOUD_SMS_TEMPLATE_CODE,
    templateParam: JSON.stringify({ code, min: "5" }),
  });

  try {
    const response = await client.sendSmsVerifyCode(sendSmsRequest);
    console.log('[ALICLOUD-DYPNS] 响应原文:', JSON.stringify(response.body));
    
    if (response.body.code === 'OK') {
      console.log(`[ALICLOUD-DYPNS] 短信发送成功: ${phone}`);
      return true;
    } else {
      console.error('[ALICLOUD-DYPNS] 短信发送失败，业务错误代码:', response.body.code, '详细信息:', response.body.message);
      throw new Error(response.body.message || `短信发送失败 (Code: ${response.body.code})`);
    }
  } catch (error: any) {
    console.error('[ALICLOUD-DYPNS] API 调用异常:', error);
    // 兼容可能出现的 data 嵌套错误
    if (error.data && error.data.Message) {
       throw new Error(error.data.Message);
    }
    throw error;
  }
}
