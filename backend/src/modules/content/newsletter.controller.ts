import { Body, Controller, Get, HttpCode, HttpStatus, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { ZodResponse } from 'nestjs-zod';
import { Public } from '../../common/decorators/public.decorator';
import { authThrottle } from '../auth/auth-rate-limit';
import { ContentMessageDto, NewsletterStatusDto, NewsletterSubscribeDto, NewsletterTokenQueryDto } from './dto/content.dto';
import { NewsletterService } from './newsletter.service';

@ApiTags('newsletter')
@Public()
@Controller('newsletter')
export class NewsletterController {
  constructor(private readonly newsletterService: NewsletterService) {}

  @Post('subscribe')
  @Throttle(authThrottle)
  @HttpCode(HttpStatus.OK)
  @ZodResponse({ status: HttpStatus.OK, type: ContentMessageDto })
  subscribe(@Body() body: NewsletterSubscribeDto) {
    return this.newsletterService.subscribe(body.email);
  }

  @Get('confirm')
  @ZodResponse({ type: NewsletterStatusDto })
  confirm(@Query() query: NewsletterTokenQueryDto) {
    return this.newsletterService.confirm(query.token);
  }

  @Get('unsubscribe')
  @ZodResponse({ type: NewsletterStatusDto })
  unsubscribe(@Query() query: NewsletterTokenQueryDto) {
    return this.newsletterService.unsubscribe(query.token);
  }
}
