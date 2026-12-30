# 准备试卷
按页序传入绝对路径。RUN 代表入口中对应平台的启动命令。目标为新的空目录。
~~~sh
RUN prepare "<工作目录>" "<文件1>" "<文件2>"
~~~
图片用 Pillow。PDF 另用 pdfplumber，优先 pdftoppm，缺失时使用内置渲染。Word 先用 自动检测到的 LibreOffice 或 Windows Word 转 PDF，使用临时副本。缺依赖时说明解决方法，允许用户直接提供 PDF。核对方向、页序、重复和缺页，无法判断时先确认。

查看每页 page-NN-view.jpg。这是用于定位的 1320 像素宽预览。page-NN.jpg 是嵌入 HTML 的底图。pages.json 保留源文件名、页码和页面高度。coordinates.json 仅为可提取文字的坐标提示，可能也包含作答，扫描版通常为空。不要直接把全文当作题干。
