import OpenAI from "openai";
import "dotenv/config";

const openai =new OpenAI({
    apiKey:process.env.OPENAI_API_KEY
});

export async function createEmbeddings ( chunks ) {
const response = await openai. embeddings . create ({
model : 'text-embedding-3-small'
,
input : chunks,
encoding_format : 'float'
,
dimensions : 1536 ,
})
return response. data ?. map ( ( item ) => item. embedding );
}