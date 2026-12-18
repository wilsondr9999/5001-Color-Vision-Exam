// The Read Me / FAQ, updated for the web version from the original "Color Vision Exam.doc"
// (exported as "Read Me.pdf") in the VB.Net project. Written in the author's voice.

import { APP_INFO } from '../appInfo'
import { LICENSE_NAME } from '../license'

const SECTIONS: { id: string; title: string }[] = [
  { id: 'what', title: 'What is this software?' },
  { id: 'how', title: 'How does it work?' },
  { id: 'accuracy', title: 'How accurate is the exam?' },
  { id: 'detect', title: 'What color vision abnormalities and deficiencies can be detected?' },
  { id: 'limits', title: 'What are the limitations of the software?' },
  { id: 'take', title: 'How do I take the test?' },
  { id: 'results', title: 'How do I interpret the results?' },
  { id: 'technical', title: 'Technical details on the software' },
  { id: 'privacy', title: 'Does the web version collect any information about me?' },
  { id: 'versions', title: 'Version information' },
  { id: 'license', title: 'License' },
  { id: 'prevalence', title: 'How many people are affected by color vision abnormalities or color vision deficiencies?' },
  { id: 'term', title: 'I notice that the term “color blind” isn’t used in this software or this Read Me. Why?' },
  { id: 'contact', title: 'How can I get in touch with you or give you feedback on the software?' },
]

/** Full text of the reference paper, on John Mollon's page at the University of Cambridge. */
const PAPER_URL = 'https://vision.psychol.cam.ac.uk/jdmollon/papers/colourmaps.pdf'

const PREVALENCE: [string, string][] = [
  ['Total color vision abnormal/deficient', '8 %'],
  ['Deuteranomalous (weak or shifted green receptors)', '6 %'],
  ['Protanope (absence of red receptors)', '1 %'],
  ['Protanomalous (weak or shifted red receptors)', '0.5 %'],
  ['Deuteranope (absence of green receptors)', '0.5 %'],
  ['Tritanope (absence of blue receptors)', '< 0.005 %'],
]

function H({ id }: { id: string }) {
  const s = SECTIONS.find((x) => x.id === id)!
  return <h3 id={`readme-${id}`}>{s.title}</h3>
}

export function ReadMe() {
  return (
    <div className="readme">
      <nav aria-label="Read Me contents" className="readme-toc">
        <p className="readme-toc-title">Contents</p>
        <ol>
          {SECTIONS.map((s) => (
            <li key={s.id}>
              <a
                href={`#readme-${s.id}`}
                onClick={(e) => {
                  e.preventDefault()
                  document.getElementById(`readme-${s.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }}
              >
                {s.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <H id="what" />
      <p>
        I wrote the Color Vision Exam software to allow people to determine if they have a color vision abnormality or color
        vision deficiency. It was originally a Windows program; this is the web version, which runs entirely in your web
        browser with nothing to download or install.
      </p>

      <H id="how" />
      <p>
        The software presents the examinee a series of isochromatic plates. These are pictures of numbers where the
        background color and the numeral color have been carefully chosen to highlight potential abnormalities and
        deficiencies in the examinee’s color vision perception. The examinee is shown in sequence 40 different isochromatic
        plates. At the end of the exam the results are tabulated and shown, along with a plain-language explanation of what
        they mean. The test takes approximately 3 to 4 minutes to complete depending on the speed of the person being tested.
      </p>

      <H id="accuracy" />
      <p>
        This is highly dependent on the accuracy of your display. Most good-quality computer monitors will be accurate
        enough for the results to be meaningful. A monitor that has been calibrated with a hardware measurement device will
        be the most accurate. Inexpensive monitors, many laptop displays, phones, tablets, projectors, and alternate output
        devices like TV displays are not accurate enough to administer this exam and give meaningful results.
      </p>
      <p>Because the exam now runs in a web browser, a few more things can change the colors you see:</p>
      <ul>
        <li>
          Night-light and blue-light filters, such as Windows Night Light, macOS Night Shift and True Tone. Turn these off
          before taking the exam.
        </li>
        <li>
          Browser extensions that change page colors, such as dark-mode extensions. Turn these off for this site. (The page
          asks the Dark Reader extension to leave it alone, but other extensions may not respect that.)
        </li>
        <li>Room lighting and viewing angle. Sit at a normal distance, directly in front of the screen, in ordinary light.</li>
      </ul>
      <p>
        The start page lists these checks under “Before you start”, and on a phone- or tablet-sized screen it shows a
        warning that the display may not be accurate enough.
      </p>

      <H id="detect" />
      <p>
        This exam can detect anomalous trichromats, who have a weakened or shifted response in either the long wavelength
        (red) or medium wavelength (green) receptors in the eye. (These conditions I refer to as a color vision
        abnormality.) It can also detect dichromats who have an absence of either the long (red), medium (green), or short
        (blue) wavelength receptors. (These conditions I refer to as color vision deficiencies.) Theoretically it can also
        detect the very rare monochromats, who would give abnormal responses to most or all of the isochromatic plates.
      </p>

      <H id="limits" />
      <p>
        The software cannot detect extremely subtle color vision abnormalities (very slightly shifted receptor response)
        reliably. The degree of sensitivity required to detect a very slight deficiency like this is below the threshold of
        the computer monitor’s color accuracy. The software also cannot quantify the degree of anyone’s color vision
        abnormality, i.e. the software may detect that some type of abnormality is present but will not be able to tell you
        if your abnormality is better or worse than someone else’s detected abnormality. All it can tell you is that your
        color vision perception falls outside established norms for most people. It is a screening tool, not a diagnosis:
        see an optometrist or ophthalmologist for a full color vision evaluation.
      </p>

      <H id="take" />
      <h4>What you need</h4>
      <ul>
        <li>
          A current web browser, such as Chrome, Edge, Firefox or Safari, with JavaScript turned on. There is nothing to
          download or install.
        </li>
        <li>
          A good-quality computer monitor, ideally calibrated with a hardware calibration device. Do not use an inexpensive
          monitor, phone, tablet, projector, or television to take the exam.
        </li>
      </ul>
      <h4>Taking the exam</h4>
      <ol>
        <li>
          Open the exam in your browser. The first time you visit, the license is shown; read it, scroll to the end, and
          click <strong>I Accept</strong>. Your browser remembers this for a year.
        </li>
        <li>Read the “Before you start” checklist, then click the <strong>Start Exam</strong> button below it.</li>
        <li>
          Instructions will be presented that explain how to take the exam, with an example of a plate that has two numbers
          superimposed. Click <strong>OK</strong> to begin. The instructions are repeated here:
          <ul>
            <li>You will be shown 40 different isochromatic plates that each contain a 2-digit number.</li>
            <li>
              When you are shown the plate, type the number that you see into the text box below it and click the{' '}
              <strong>I See this Number</strong> button, or press <kbd>Enter</kbd>.
            </li>
            <li>
              If you cannot see any number in the image, click the <strong>I Cannot See a Number</strong> button, or press
              the <kbd>N</kbd> key.
            </li>
            <li>Your progress through the exam (“Plate 3 of 40”) is shown above the plate.</li>
            <li>
              There will be some plates that are shown that everyone should be able to see, regardless of any color vision
              abnormality or deficiency. These are called “Control – Everybody” plates.
            </li>
            <li>
              There are some plates that are shown that do not have a number in them (i.e. nobody can see a number). These
              are called “Control – Nobody” plates. Both types of control plates are necessary to ensure that the person
              taking the exam is not attempting to cloud the results with guessed answers.
            </li>
            <li>
              The other plates in the exam are chosen such that the background color and the number’s color are difficult or
              impossible to differentiate for people with certain types of color vision abnormalities or deficiencies.
            </li>
            <li>
              You may see some plates that appear to have two different 2-digit numbers superimposed over each other. If you
              see this, choose whichever number appears to stand out more. If it is difficult to tell which number stands
              out more, click <strong>I Cannot See a Number</strong>.
            </li>
          </ul>
        </li>
      </ol>

      <H id="results" />
      <p>
        The results will be shown to you after the 40 plates have been shown and answered. The results are tabulated based
        on what type of plate was shown, and whether the answers you gave were consistent with someone who has normal color
        vision or consistent with someone who has a color vision abnormality or deficiency. A count that is outside the
        normal range is shown in an <span className="flag-badge flag-badge-sample">orange box</span>. (Orange with a dark
        number was chosen because it stays easy to see for people with any type of color vision; red, which the original
        program used, looks almost black to a protan.) Below the table, the exam explains in plain language what any
        highlighted counts mean.
      </p>
      <p>
        The exam also times how long you take to answer each plate, and the table shows your average time, to the tenth of
        a second, for each type of plate. The time doesn’t count while the About box, this Read Me or the license is open,
        or while the exam’s browser tab is hidden. Your average time for the “Control – Everybody” plates is your baseline,
        since everyone can see those numbers easily. Any other type of plate where your average time is 2.5 times your
        baseline or more is shown in an orange box. Taking much longer on one type of plate can mean those plates were
        harder for you to see, even where your answers were right.
      </p>
      <p>
        To keep your results, or to show them to your optometrist or ophthalmologist, click <strong>Save as PDF</strong>{' '}
        in the results window. The PDF has the date and time of the exam, the same table and explanation, and notes for
        the eye-care professional on how the plates are made and scored. It is made in your browser and saved straight to
        your computer; it isn’t sent anywhere.
      </p>
      <h4>Control – Everybody Plates</h4>
      <p>
        There are 10 of these plates in the exam, and everyone should be able to answer all 10 correctly. Incorrect responses
        to these plates may indicate a typing error during the exam or a mistake in button clicking (i.e. clicking I Cannot
        See a Number instead of clicking I See this Number). Any incorrect answer is highlighted.
      </p>
      <h4>Control – Nobody Plates</h4>
      <p>
        There are 5 of these plates in the exam, and nobody should see a number in these plates. In other words, the
        correct response to these plates is clicking the I Cannot See a Number button. Incorrect responses to these plates
        indicate that the examinee is guessing at many of the plates in the exam, or is “trying too hard” to see a number.
        Any incorrect answer is highlighted, and the exam suggests taking it again before relying on the other results.
      </p>
      <h4>Deuteranomalous/Deuteranope Detection Plates</h4>
      <p>
        There are 10 of these plates in the exam. Those individuals with abnormalities in the medium wavelength color
        receptors (green) will have varying amounts of difficulty with these plates. Those with only slight anomalies will
        generally get some plates correct but will almost always answer incorrectly to at least a few. Deuteranopic
        dichromats will generally incorrectly answer most or all of these plates. Two or more incorrect answers are
        highlighted.
      </p>
      <h4>Protanomalous/Protanope Detection Plates</h4>
      <p>
        There are 10 of these plates in the exam. Those individuals with abnormalities in the long wavelength color
        receptors (red) will have varying amounts of difficulty with these plates. Those with only slight anomalies will
        generally get some plates correct but will almost always answer incorrectly to at least a few. Protanopic
        dichromats will generally incorrectly answer most or all of these plates. Two or more incorrect answers are
        highlighted.
      </p>
      <h4>Tritanope Detection Plates</h4>
      <p>
        There are 5 of these plates in the exam. (Only 5 are used because the defect is very rare, and virtually always a
        dichromat.) Those very few individuals with a deficiency in the short wavelength color receptors (blue) will have
        difficulty with these plates. There is almost no incidence of tritanomalous abnormality (shifted or weak blue) –
        anyone with a defect in the short wavelength color receptors is almost always a tritanopic dichromat. These
        individuals will incorrectly answer virtually all of these plates. Any incorrect answer is highlighted.
      </p>

      <H id="technical" />
      <h4>References</h4>
      <p>
        The primary algorithm used in the program for generating the colors is given in the paper{' '}
        <a href={PAPER_URL} target="_blank" rel="noopener noreferrer">
          <cite>Digital Video Colourmaps for Checking the Legibility of Displays by Dichromats</cite>
        </a>
        , by Françoise Viénot, Hans Brettel, and John D. Mollon (<i>Color Research &amp; Application</i>, vol. 24, no. 4,
        pp. 243–252, 1999).
      </p>
      <h4>Features of the exam</h4>
      <p>
        The exam generates all plates from scratch during the exam – the plates have not been pre-generated and
        predetermined. This ensures that the exam is different every time and prevents memorizing plates. The 2-digit
        numbers inside the plate are random, the colors are randomly chosen (but matched for the abnormality that the plate
        is testing for), and the order of the different plates that are testing for different abnormalities is also
        randomized. This level of randomization enables the software to generate approximately 7,000,000 different plates
        for each abnormality tested.
      </p>
      <h4>Digital Displays vs. Ishihara Printed Plates</h4>
      <p>
        The normal method for testing and identifying those individuals with a color vision deficiency is the printed
        Ishihara Colour Vision Deficiency test, usually given by an optometrist or ophthalmologist. The Ishihara test is
        similar to what is given here, and uses multiple printed plates with pigments of specific colors. The Ishihara test
        has been the gold standard for this test for many years, because the pigments used are designed to reflect specific
        wavelengths of light. Pigments can be chosen to reflect almost any color across the visible spectrum.
      </p>
      <p>
        Digital video displays like computer monitors are different. They cannot produce any arbitrary wavelength, they can
        only produce three: Red, Green, and Blue. As a result, the conventional wisdom for many years has been that a
        computer monitor cannot produce a valid color vision examination, because the colors cannot be selected to cause
        the proper differentiation in response between an individual with normal color vision and an individual with a
        deficiency. That is true if the same methods used for selecting the Ishihara colors are applied to a computer-based
        exam. Indeed, many exams given on computer monitors attempt to simply replicate the Ishihara colors, which won’t
        work at all.
      </p>
      <p>
        This exam uses a completely different method for generating the colors. In the paper cited above, researchers in
        Paris and Cambridge showed how to calculate, from the red, green, and blue light of a standard digital display,
        exactly how strongly a color stimulates each of the long, medium, and short wave cones, and they used it to find
        the colors that protanopes and deuteranopes confuse. This exam builds on their method: on each detection plate, the
        number’s color differs from the background’s in the stimulation of only one type of cone – the long wave cones for
        the protan plates, the medium wave cones for the deutan plates, and the short wave cones for the tritan plates.
        Someone whose vision is missing or weak in that type of cone has difficulty seeing the number. (The paper itself
        covers protanopes and deuteranopes; the tritan plates extend the same cone calculations to the short wave cones.)
        The method here is completely different from how the pigments are used on the Ishihara plates, and is specifically
        designed from the ground up to be used on digital displays.
      </p>
      <p>
        As is noted elsewhere in the app, there are limitations. Low quality digital displays, displays that are
        out-of-calibration, displays that are not designed for accurate colors (phones, tablets), and interfering software
        (blue light filters) will all cause problems with the exam. Further, even if taken on a good quality desktop monitor,
        this exam is only a screening – it is not diagnostic. An optometrist or ophthalmologist should be consulted for a
        final determination. The exam can save the results to PDF for the medical professional to consult when performing
        their medical evaluation.
      </p>

      <H id="privacy" />
      <p>
        No. The exam runs entirely in your browser: the plates are generated there, your answers stay there, and nothing
        about your answers or results is sent anywhere. The only thing the site stores is a cookie recording that you
        accepted the license, so the license isn’t shown again for a year. (Like any website, the web server that hosts the
        exam may keep standard access logs.)
      </p>

      <H id="versions" />
      <dl className="readme-versions">
        <dt>1.0</dt>
        <dd>Initial release, a Windows program for the Microsoft .NET Framework 2.0.</dd>
        <dt>2.0.0</dt>
        <dd>
          Web version: the exam runs in any current web browser with nothing to install. Changes from the Windows program:
          <ul>
            <li>Released as free, open-source software under the {LICENSE_NAME}, with the source code published.</li>
            <li>
              Fixed: the tritan plates could choose the second number’s color outside the intended range of colors.
            </li>
            <li>Fixed: the order of the plates is now shuffled evenly; some orders were more likely than others.</li>
            <li>Fixed: two smaller errors in the random-number and plate-drawing code.</li>
            <li>Results now include a plain-language explanation, and out-of-range counts are shown in an orange box.</li>
            <li>A progress bar, an example plate in the instructions, and the <kbd>N</kbd> keyboard shortcut.</li>
          </ul>
        </dd>
        <dt>2.1.0</dt>
        <dd>
          <ul>
            <li>
              The exam times each answer, and the results show the average time for each type of plate, to the tenth of a
              second. A type of plate whose average time is 2.5 times or more the average for the “Control – Everybody”
              plates is shown in an orange box.
            </li>
            <li>
              The “Control – Everybody” plates increased from 5 to 10, for a steadier baseline time, so the exam now has 40
              plates.
            </li>
            <li>
              Fixed: when a plate was shown larger or smaller than its original size, some of the thin black lines between
              the dots were wider than others. Every dot, and every line between them, is now the same size at any plate
              size.
            </li>
          </ul>
        </dd>
        <dt>2.2.0</dt>
        <dd>
          <ul>
            <li>
              The results can be saved as a PDF, with notes on how the exam is scored, to keep or to give to an eye-care
              professional.
            </li>
          </ul>
        </dd>
      </dl>

      <H id="license" />
      <p>
        This software is free software: you can redistribute it and/or modify it under the terms of the GNU Affero General
        Public License as published by the Free Software Foundation, either version 3 of the License, or (at your option)
        any later version. It comes with no warranty of any kind; see the license for details. Use <strong>View
        license</strong> at the bottom of the page to read the full license. The source code is published at{' '}
        <a href={APP_INFO.sourceUrl} target="_blank" rel="noopener noreferrer">
          {APP_INFO.sourceUrl.replace(/^https:\/\//, '')}
        </a>
        . (The original Windows program was freeware for personal use only; the web version replaces that license.)
      </p>

      <H id="prevalence" />
      <p>
        Approximately 8 % of all men have some form of color vision abnormality or deficiency. This figure and the breakdown
        that follows vary somewhat with the region of the world and the testing method used to detect these color
        abnormal/deficient individuals. The particular types of abnormalities and deficiencies are approximately broken down
        as follows:
      </p>
      <table className="readme-table">
        <tbody>
          {PREVALENCE.map(([label, value]) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              <td>{value}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        Because the genetic defect that causes these abnormalities/deficiencies is located on the X chromosome, the
        abnormalities/deficiencies are sex-linked, affecting men much more often than women. Only about 0.4 % of women have a
        color vision abnormality/deficiency.
      </p>

      <H id="term" />
      <p>
        I dislike that term. I feel it’s extremely inaccurate and serves to perpetuate the myth that “color blind”
        individuals can’t see any color at all. Individuals with a color vision abnormality (deuteranomaly or protanomaly)
        or a color vision deficiency (deuteranope or protanope) are not “blind” in the slightest. Their perception of colors
        is outside the established normal range for most people. I use the terms “color vision abnormality” and “color
        vision deficiency” because they accurately describe the conditions.
      </p>

      <H id="contact" />
      <p>
        Please open an issue on the project’s GitHub page at{' '}
        <a href={`${APP_INFO.sourceUrl}/issues`} target="_blank" rel="noopener noreferrer">
          {`${APP_INFO.sourceUrl.replace(/^https:\/\//, '')}/issues`}
        </a>
        . I can’t guarantee that I can respond to everything, but I do read all of it. All feedback is welcome.
      </p>
      <p className="readme-signoff">
        Thanks for your interest in the software,
        <br />
        Dan Wilson
      </p>
    </div>
  )
}
