FROM node:20

RUN apt update && apt install -y ffmpeg
WORKDIR /app

COPY myplugins /myplugins

RUN git clone https://github.com/MR-SAQLAIN/levanter.git . .
RUN cp /myplugins/*.js plugins/

RUN yarn install
CMD ["node", "index.js"]
