' Parity harness: runs the original PICP.vb colour functions on a fixed grid of inputs
' and prints the results as JSON. build.sh splices the functions in unchanged from
' PICP.vb where the marker comment is, compiles with the .NET Framework vbc, and
' writes src/engine/__fixtures__/vb-parity.json.

Imports System.Math
Imports System.Drawing
Imports System.Text
Imports System.Globalization

Module Harness
    Private Structure YUVColor
        Public Y, U, V As Double
    End Structure
    Private Structure YSPColor
        Public Y, S, P As Double
    End Structure
    Private Structure LMSColor
        Public L, M, S As Double
    End Structure
    Private Structure RGBColor
        Public R, G, B As Double
    End Structure

    '@@PICP_FUNCTIONS@@

    ' The cone-limit block repeated inline in PICP.GenerateColors, reproduced here.
    Private Function PushL(ByVal c As LMSColor) As LMSColor
        Dim minimum As Double = MinL(c)
        Dim maximum As Double = MaxL(c)
        If ((c.L - minimum) / minimum) > ((maximum - c.L) / c.L) Then
            c.L = minimum
        Else
            c.L = maximum
        End If
        Return c
    End Function
    Private Function PushM(ByVal c As LMSColor) As LMSColor
        Dim minimum As Double = MinM(c)
        Dim maximum As Double = MaxM(c)
        If ((c.M - minimum) / minimum) > ((maximum - c.M) / c.M) Then
            c.M = minimum
        Else
            c.M = maximum
        End If
        Return c
    End Function
    Private Function PushS(ByVal c As LMSColor) As LMSColor
        Dim minimum As Double = MinS(c)
        Dim maximum As Double = MaxS(c)
        If ((c.S - minimum) / minimum) > ((maximum - c.S) / c.S) Then
            c.S = minimum
        Else
            c.S = maximum
        End If
        Return c
    End Function

    Private Function F(ByVal d As Double) As String
        If Double.IsNaN(d) Then Return """NaN"""
        If Double.IsPositiveInfinity(d) Then Return """Infinity"""
        If Double.IsNegativeInfinity(d) Then Return """-Infinity"""
        Return d.ToString("R", CultureInfo.InvariantCulture)
    End Function
    Private Function A(ByVal ParamArray v() As Double) As String
        Dim parts(v.Length - 1) As String
        For i As Integer = 0 To v.Length - 1
            parts(i) = F(v(i))
        Next
        Return "[" & String.Join(",", parts) & "]"
    End Function
    Private Function ARgb(ByVal c As RGBColor) As String
        Return A(c.R, c.G, c.B)
    End Function
    Private Function ALms(ByVal c As LMSColor) As String
        Return A(c.L, c.M, c.S)
    End Function

    Sub Main()
        Dim sb As New StringBuilder()
        Dim levels() As Double = {0, 1, 17, 64, 100, 128, 173, 200, 254, 255}
        Dim first As Boolean

        sb.Append("{""rgb"":[")
        first = True
        For Each r As Double In levels
            For Each g As Double In levels
                For Each b As Double In levels
                    Dim c As RGBColor
                    c.R = r : c.G = g : c.B = b
                    Dim yuv As YUVColor = RGBToYUV(c)
                    Dim lms As LMSColor = RGBToLMS(c)
                    If Not first Then sb.Append(",")
                    first = False
                    sb.Append("{""in"":" & A(r, g, b))
                    sb.Append(",""yuv"":" & A(yuv.Y, yuv.U, yuv.V))
                    sb.Append(",""yuvRgb"":" & ARgb(YUVToRGB(yuv)))
                    sb.Append(",""lms"":" & ALms(lms))
                    sb.Append(",""lmsRgb"":" & ARgb(LMSToRGB(lms)))
                    sb.Append(",""lim"":" & A(MinL(lms), MaxL(lms), MinM(lms), MaxM(lms), MinS(lms), MaxS(lms)))
                    sb.Append(",""push"":{""L"":" & ALms(PushL(lms)) & ",""M"":" & ALms(PushM(lms)) & ",""S"":" & ALms(PushS(lms)) & "}")
                    sb.Append("}")
                Next
            Next
        Next
        sb.Append("],""ysp"":[")

        Dim lumas() As Double = {0, 30, 128, 200, 255}
        Dim sats() As Double = {0, 40, 255}
        Dim shifts() As Double = {15, -15, 120, -120, 400}
        first = True
        For Each y As Double In lumas
            For p As Double = -180 To 180 Step 7.5
                For Each s As Double In sats
                    Dim c As YSPColor
                    c.Y = y : c.S = s : c.P = p
                    Dim yuv As YUVColor = YSPToYUV(c)
                    If Not first Then sb.Append(",")
                    first = False
                    sb.Append("{""in"":" & A(y, s, p))
                    sb.Append(",""maxSat"":" & F(MaxSat(c)))
                    sb.Append(",""yuv"":" & A(yuv.Y, yuv.U, yuv.V))
                    sb.Append(",""shift"":[")
                    For i As Integer = 0 To shifts.Length - 1
                        Dim sh As YSPColor = PhaseShift(c, shifts(i))
                        If i > 0 Then sb.Append(",")
                        sb.Append(A(sh.Y, sh.S, sh.P))
                    Next
                    sb.Append("]}")
                Next
            Next
        Next
        sb.Append("],""shifts"":" & A(shifts))

        sb.Append(",""angles"":[")
        first = True
        For ang As Double = -1000 To 1000 Step 37.3
            If Not first Then sb.Append(",")
            first = False
            sb.Append(A(ang, NormalizeAngle(ang)))
        Next
        sb.Append("]}")

        Console.Out.Write(sb.ToString())
    End Sub
End Module
