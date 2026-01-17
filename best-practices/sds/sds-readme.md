# 官方说明：
1. 应用凭证
凭证获取
创建应用审核通过后，应用凭证信息将通过邮箱发送到你申请的邮箱地址。
应用凭证（appid、appsecret）用于区分不同的商户身份，使用该凭证可访问和操作对应的商户数据，请谨慎管理
●appid：应用唯一的ID，在验签sign时使用
●appsecret：应用的秘钥，在验签sign时使用
应用授权
签名
_sign，使用应用凭证如下算法计算得到：
注意：出于安全考虑，在计算_sign时，需要加入时间戳，毫秒值，如果与当前时间差1分钟，则会提示报错，建议值是当前时间戳
1 将参数的key值以及应用凭证appid、appsecret 按ASCII顺序排列
2 以&拼接 3 如果有post或put传递body参数则在最后加上&加上body的值
4 md5算法加密后获得的值为应用授权凭证_sign
注：如果使用的授权账号为服务商类型，则必须传merchantId表示对应的商户,否则会报错
示例如下：
● _appid：wx012e99156c141abc
● _appsecret：71f991087d210c0b3870511375777a5b
● _timestamp：1544407499000
_sign计算如下：
GET方式传参
如此时用的参数是username：admin、password：ziguang，则拼接字符串：
_appid=wx012e99156c141abc&_appsecret=71f991087d210c0b3870511375777a5b&_timestamp=1544407499000&password=ziguang&username=admin
md5算法加密后为：cc319b4c5c271360ecac66c68a019b79
POST 方式传参
post，用的是application/x-www-form-urlencoded方式传递参数
如此时用的参数是sender_no=abc,sender=sender，则拼接字符串
_appid=wx012e99156c141abc&_appsecret=71f991087d210c0b3870511375777a5b&_timestamp=1544407499000&sender=sender&sender_no=abc
md5算法加密后为：58623e6bf1ae7eb4ce763593e75fdf88
最终url：
_appid=wx012e99156c141abc&_timestamp=1544407499000&_sign=58623e6bf1ae7eb4ce763593e75fdf88
post，用的是Content-Type=application/json方式传递参数
如此时用的参数是json参数{"address":{"country":"CN"}}，则拼接字符串
_appid=wx012e99156c141abc&_appsecret=71f991087d210c0b3870511375777a5b&_timestamp=1544407499000&{"address":{"country":"CN"}}
md5算法加密后为：528330e65be47502df0df1cc2847eb06
说明
a你使用本文档提供的API可对商户数据进行相关操作，如图片上传、提交订单、获取跟踪信息等
接口环境host
● 生产环境 https://merchantapi.sdspod.com
接口返回数据规范
● 接口返回的http code非200即为错误
● 错误返回统一的格式
{  "ret": "错误码",  "msg": "错误原因"}

租户操作子商户
● 如果是租户想要操作子商户则需要在参数中带上 _merchantCode=<商户名称> 
● 使用方式与_appid 类似

# debug
## 1. 返回html，而不是预期的json
        - 可能：数据表单缺少数据
        - 鉴权失败，尤其是商户号
  
# 开发secret
商户号：Pandagooo
AppID：d6397q2ctpqz4k8eqdp8d8y48uo0dmxn","appsecret":"c1ilp66k6t6p2bnmwerqstrhaklnk6uflfknc20oxht2p0f44svqr0n173x7g3zxpm8lw54558cbemynl7hz85vmeoamv6qrn8nqz1ilo5q0mq0su9l5kyp5yzz0lluo